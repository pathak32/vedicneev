/**
 * Sender for LinkedIn's official UGC Posts API (v2/ugcPosts) — the
 * fetch-and-auth counterpart to composePost.ts's pure text formatter.
 * Reads LINKEDIN_ACCESS_TOKEN/LINKEDIN_AUTHOR_URN at call time rather than
 * module load, same convention as whatsappService.ts, so a missing config
 * fails the individual publish action, not the whole route.
 */

const LINKEDIN_API_VERSION = "202401";

export interface PublishLinkedInPostResult {
  success: boolean;
  postUrn: string | null;
  error?: string;
  /** True when an image was requested but the post went out as plain text instead. */
  imageSkipped?: boolean;
  /** True when LinkedIn rejected the access token itself (expired, revoked or invalid). */
  tokenExpired?: boolean;
}

export interface PostImage {
  bytes: Uint8Array;
  altText: string;
}

function authHeaders(accessToken: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    "X-Restli-Protocol-Version": "2.0.0",
    "LinkedIn-Version": LINKEDIN_API_VERSION,
  };
}

/**
 * Uploads an image through LinkedIn's register-upload flow and returns the
 * asset URN to attach to a post, or null if any step fails. Never throws:
 * the caller falls back to a text-only post.
 */
async function uploadImage(accessToken: string, authorUrn: string, bytes: Uint8Array): Promise<string | null> {
  try {
    const register = await fetch("https://api.linkedin.com/v2/assets?action=registerUpload", {
      method: "POST",
      headers: authHeaders(accessToken),
      body: JSON.stringify({
        registerUploadRequest: {
          recipes: ["urn:li:digitalmediaRecipe:feedshare-image"],
          owner: authorUrn,
          serviceRelationships: [{ relationshipType: "OWNER", identifier: "urn:li:userGeneratedContent" }],
        },
      }),
    });
    if (!register.ok) return null;

    const registered = await register.json();
    const uploadUrl: string | undefined =
      registered?.value?.uploadMechanism?.["com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"]?.uploadUrl;
    const asset: string | undefined = registered?.value?.asset;
    if (!uploadUrl || !asset) return null;

    const upload = await fetch(uploadUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}` },
      // A Uint8Array is a valid fetch body at runtime; this TS lib version just doesn't list it.
      body: bytes as unknown as BodyInit,
    });
    return upload.ok ? asset : null;
  } catch {
    return null;
  }
}

async function createPost(
  accessToken: string,
  authorUrn: string,
  text: string,
  image: { asset: string; altText: string } | null
): Promise<Response> {
  const shareContent = image
    ? {
        shareCommentary: { text },
        shareMediaCategory: "IMAGE",
        media: [{ status: "READY", description: { text: image.altText }, media: image.asset, title: { text: image.altText } }],
      }
    : { shareCommentary: { text }, shareMediaCategory: "NONE" };

  return fetch("https://api.linkedin.com/v2/ugcPosts", {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({
      author: authorUrn,
      lifecycleState: "PUBLISHED",
      specificContent: { "com.linkedin.ugc.ShareContent": shareContent },
      visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
    }),
  });
}

export interface PostVideo {
  bytes: Uint8Array;
  /** Short title LinkedIn shows with the video. */
  title: string;
}

const VIDEO_READY_TIMEOUT_MS = 45_000;
const VIDEO_POLL_INTERVAL_MS = 3_000;

/**
 * Uploads an MP4 through the same register-upload flow as images, with the
 * feedshare-video recipe (Share on LinkedIn, w_member_social), then waits
 * until LinkedIn has finished processing it. Returns the asset URN, or an
 * error message. Never throws.
 */
async function uploadVideo(
  accessToken: string,
  authorUrn: string,
  bytes: Uint8Array
): Promise<{ asset: string } | { error: string }> {
  try {
    const register = await fetch("https://api.linkedin.com/v2/assets?action=registerUpload", {
      method: "POST",
      headers: authHeaders(accessToken),
      body: JSON.stringify({
        registerUploadRequest: {
          recipes: ["urn:li:digitalmediaRecipe:feedshare-video"],
          owner: authorUrn,
          serviceRelationships: [{ relationshipType: "OWNER", identifier: "urn:li:userGeneratedContent" }],
        },
      }),
    });
    if (!register.ok) {
      const data = await register.json().catch(() => null);
      return { error: data?.message ?? `Video register failed (${register.status}).` };
    }

    const registered = await register.json();
    const uploadUrl: string | undefined =
      registered?.value?.uploadMechanism?.["com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"]?.uploadUrl;
    const asset: string | undefined = registered?.value?.asset;
    if (!uploadUrl || !asset) return { error: "LinkedIn gave no upload address for the video." };

    const upload = await fetch(uploadUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/octet-stream" },
      body: bytes as unknown as BodyInit,
    });
    if (!upload.ok) return { error: `Video upload failed (${upload.status}).` };

    // The post can only reference the video once processing has finished.
    const assetId = asset.split(":").pop();
    const deadline = Date.now() + VIDEO_READY_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const check = await fetch(`https://api.linkedin.com/v2/assets/${assetId}`, { headers: authHeaders(accessToken) });
      if (check.ok) {
        const info = await check.json().catch(() => null);
        const status: string | undefined = info?.recipes?.[0]?.status;
        if (status === "AVAILABLE") return { asset };
        if (status === "PROCESSING_FAILED" || status === "CLIENT_ERROR") return { error: `LinkedIn could not process the video (${status}).` };
      }
      await new Promise((resolve) => setTimeout(resolve, VIDEO_POLL_INTERVAL_MS));
    }
    return { error: "LinkedIn was still processing the video after 45 seconds." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Video upload failed." };
  }
}

/**
 * Publishes one video post as LINKEDIN_AUTHOR_URN. Unlike the image path
 * there is deliberately no text-only fallback: a daily video post that went
 * out as bare text would use up the day's slot without the video.
 */
export async function publishLinkedInVideoPost(text: string, video: PostVideo): Promise<PublishLinkedInPostResult> {
  const accessToken = process.env.LINKEDIN_ACCESS_TOKEN;
  const authorUrn = process.env.LINKEDIN_AUTHOR_URN;

  if (!accessToken || !authorUrn) {
    return { success: false, postUrn: null, error: "LINKEDIN_ACCESS_TOKEN / LINKEDIN_AUTHOR_URN not configured." };
  }

  const uploaded = await uploadVideo(accessToken, authorUrn, video.bytes);
  if ("error" in uploaded) {
    return { success: false, postUrn: null, error: uploaded.error, tokenExpired: /401|token.*(expired|revoked|invalid)/i.test(uploaded.error) };
  }

  try {
    const response = await fetch("https://api.linkedin.com/v2/ugcPosts", {
      method: "POST",
      headers: authHeaders(accessToken),
      body: JSON.stringify({
        author: authorUrn,
        lifecycleState: "PUBLISHED",
        specificContent: {
          "com.linkedin.ugc.ShareContent": {
            shareCommentary: { text },
            shareMediaCategory: "VIDEO",
            media: [{ status: "READY", media: uploaded.asset, title: { text: video.title } }],
          },
        },
        visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
      }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      const error: string = data?.message ?? `LinkedIn API error (${response.status}).`;
      return { success: false, postUrn: null, error, tokenExpired: response.status === 401 || /token.*(expired|revoked|invalid)/i.test(error) };
    }

    return { success: true, postUrn: response.headers.get("x-restli-id") };
  } catch (error) {
    return { success: false, postUrn: null, error: error instanceof Error ? error.message : "Failed to publish." };
  }
}

export interface AddLinkedInCommentResult {
  success: boolean;
  commentUrn: string | null;
  error?: string;
}

/**
 * Adds a comment to a post as LINKEDIN_AUTHOR_URN, through v2/socialActions
 * (covered by the same w_member_social permission that creates the post).
 * Used for the link comment under each daily video. LinkedIn can take a
 * moment to make a new post commentable, so one failed try is retried once.
 */
export async function addLinkedInComment(postUrn: string, text: string): Promise<AddLinkedInCommentResult> {
  const accessToken = process.env.LINKEDIN_ACCESS_TOKEN;
  const authorUrn = process.env.LINKEDIN_AUTHOR_URN;
  if (!accessToken || !authorUrn) {
    return { success: false, commentUrn: null, error: "LINKEDIN_ACCESS_TOKEN / LINKEDIN_AUTHOR_URN not configured." };
  }

  let lastError = "Comment failed.";
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 3_000));
    try {
      const response = await fetch(`https://api.linkedin.com/v2/socialActions/${encodeURIComponent(postUrn)}/comments`, {
        method: "POST",
        headers: authHeaders(accessToken),
        body: JSON.stringify({ actor: authorUrn, object: postUrn, message: { text } }),
      });
      const data = await response.json().catch(() => null);
      if (response.ok) {
        return { success: true, commentUrn: data?.commentUrn ?? data?.["$URN"] ?? response.headers.get("x-restli-id") };
      }
      lastError = data?.message ?? `LinkedIn API error (${response.status}).`;
      if (response.status === 401 || response.status === 403) break; // Retrying won't help.
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Comment failed.";
    }
  }
  return { success: false, commentUrn: null, error: lastError };
}

/**
 * Publishes share content as the configured LINKEDIN_AUTHOR_URN (an
 * organization or member URN, e.g. "urn:li:organization:12345678"). With an
 * image, it tries to upload and attach it; if the upload fails, or LinkedIn
 * rejects the image post, the same text goes out as a plain post instead
 * (reported via imageSkipped), so an image problem never costs a post.
 * LinkedIn returns the new post's URN in the `x-restli-id` response header
 * (its documented convention for ugcPosts), with the body normally empty on
 * success — so that header, not the body, is read first.
 */
export async function publishLinkedInPost(text: string, image?: PostImage): Promise<PublishLinkedInPostResult> {
  const accessToken = process.env.LINKEDIN_ACCESS_TOKEN;
  const authorUrn = process.env.LINKEDIN_AUTHOR_URN;

  if (!accessToken || !authorUrn) {
    return { success: false, postUrn: null, error: "LINKEDIN_ACCESS_TOKEN / LINKEDIN_AUTHOR_URN not configured." };
  }

  try {
    let attached: { asset: string; altText: string } | null = null;
    if (image) {
      const asset = await uploadImage(accessToken, authorUrn, image.bytes);
      if (asset) attached = { asset, altText: image.altText };
    }

    let response = await createPost(accessToken, authorUrn, text, attached);
    let imageSkipped = Boolean(image) && !attached;

    // An image post LinkedIn refused created nothing, so retrying as text can't double-post.
    if (!response.ok && attached) {
      response = await createPost(accessToken, authorUrn, text, null);
      imageSkipped = true;
    }

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      const error: string = data?.message ?? `LinkedIn API error (${response.status}).`;
      return { success: false, postUrn: null, error, tokenExpired: response.status === 401 || /token.*(expired|revoked|invalid)/i.test(error) };
    }

    return { success: true, postUrn: response.headers.get("x-restli-id"), imageSkipped };
  } catch (error) {
    return {
      success: false,
      postUrn: null,
      error: error instanceof Error ? error.message : "Failed to publish.",
    };
  }
}
