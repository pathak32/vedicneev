// Posts a daily video as an Instagram Reel and as a Facebook Page Reel through
// Meta's Graph API, with the Page access token from meta-token.mjs. Both use
// Meta's resumable upload to rupload.facebook.com, so the video needs no
// public URL. Runs inside the GitHub workflow.
const GRAPH = "https://graph.facebook.com/v26.0";
const RUPLOAD = "https://rupload.facebook.com";
const VERSION = "v26.0";
const POLL_MS = 10_000;
const POLL_LIMIT_MS = 5 * 60_000;

export const instagramSecrets = ["META_PAGE_ACCESS_TOKEN", "INSTAGRAM_USER_ID"];
export const facebookSecrets = ["META_PAGE_ACCESS_TOKEN", "FACEBOOK_PAGE_ID"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function graph(method, path, params, token) {
  const body = new URLSearchParams({ ...params, access_token: token });
  const url = method === "GET" ? `${GRAPH}/${path}?${body}` : `${GRAPH}/${path}`;
  const response = await fetch(url, method === "GET" ? {} : { method, body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) throw new Error(data.error?.message ?? `Graph API error ${response.status}`);
  return data;
}

async function rupload(path, bytes, token) {
  const response = await fetch(`${RUPLOAD}/${path}`, {
    method: "POST",
    headers: {
      Authorization: `OAuth ${token}`,
      offset: "0",
      file_size: String(bytes.byteLength),
      "Content-Type": "application/octet-stream",
    },
    body: bytes,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false || data.error) {
    throw new Error(`Video upload to Meta failed: ${data.error?.message ?? data.debug_info?.message ?? response.status}`);
  }
}

/** Instagram Reel; returns { id }. Throws on any failure. */
// If Meta's upload server refuses the file (it answered "Request processing
// failed" for every try on Dec 28, 2026), Instagram fetches the same video
// from its public GitHub address instead. A container whose upload failed is
// never published, so nothing posts twice.
// coverUrl, when given, is the public address of the cover JPEG; Instagram
// shows it as the Reel's cover (its centre square in the profile grid).
export async function postToInstagram({ bytes, caption, videoUrl, coverUrl }, env = process.env) {
  const token = env.META_PAGE_ACCESS_TOKEN;
  const igUser = env.INSTAGRAM_USER_ID;
  const cover = coverUrl ? { cover_url: coverUrl } : {};
  let container = await graph("POST", `${igUser}/media`, { media_type: "REELS", upload_type: "resumable", caption, share_to_feed: "true", ...cover }, token);
  try {
    await rupload(`ig-api-upload/${VERSION}/${container.id}`, bytes, token);
  } catch (error) {
    if (!videoUrl) throw error;
    console.log(`instagram: direct upload refused (${error.message}); asking Instagram to fetch the video from GitHub.`);
    container = await graph("POST", `${igUser}/media`, { media_type: "REELS", video_url: videoUrl, caption, share_to_feed: "true", ...cover }, token);
  }

  const deadline = Date.now() + POLL_LIMIT_MS;
  for (;;) {
    const { status_code: status } = await graph("GET", container.id, { fields: "status_code" }, token);
    if (status === "FINISHED") break;
    if (status !== "IN_PROGRESS") throw new Error(`Instagram could not process the video (${status}).`);
    if (Date.now() > deadline) throw new Error("Instagram was still processing the video after 5 minutes.");
    await sleep(POLL_MS);
  }
  const published = await graph("POST", `${igUser}/media_publish`, { creation_id: container.id }, token);
  return { id: published.id };
}

/** Facebook Page Reel; returns { id }. Throws on any failure. */
// Facebook's Reels API takes no cover, so the cover is the video's own first
// half second (add-cover.mjs).
export async function postToFacebook({ bytes, caption }, env = process.env) {
  const token = env.META_PAGE_ACCESS_TOKEN;
  const page = env.FACEBOOK_PAGE_ID;
  const { video_id: videoId } = await graph("POST", `${page}/video_reels`, { upload_phase: "start" }, token);
  await rupload(`video-upload/${VERSION}/${videoId}`, bytes, token);
  await graph("POST", `${page}/video_reels`, { upload_phase: "finish", video_id: videoId, video_state: "PUBLISHED", description: caption }, token);
  return { id: videoId, url: `https://www.facebook.com/reel/${videoId}` };
}

/** Instagram carousel from public JPEG addresses; returns { id }. Throws on any failure. */
export async function postCarouselToInstagram({ imageUrls, caption }, env = process.env) {
  const token = env.META_PAGE_ACCESS_TOKEN;
  const igUser = env.INSTAGRAM_USER_ID;
  const children = [];
  for (const imageUrl of imageUrls) {
    const child = await graph("POST", `${igUser}/media`, { image_url: imageUrl, is_carousel_item: "true" }, token);
    children.push(child.id);
  }
  const container = await graph("POST", `${igUser}/media`, { media_type: "CAROUSEL", children: children.join(","), caption }, token);
  const deadline = Date.now() + POLL_LIMIT_MS;
  for (;;) {
    const { status_code: status } = await graph("GET", container.id, { fields: "status_code" }, token);
    if (status === "FINISHED") break;
    if (status !== "IN_PROGRESS") throw new Error(`Instagram could not process the carousel (${status}).`);
    if (Date.now() > deadline) throw new Error("Instagram was still processing the carousel after 5 minutes.");
    await sleep(POLL_MS);
  }
  const published = await graph("POST", `${igUser}/media_publish`, { creation_id: container.id }, token);
  return { id: published.id };
}

/** Facebook Page post with several photos (a carousel); returns { id, url }. Throws on any failure. */
// Each photo is uploaded unpublished first, then all are attached to one post,
// so nothing shows on the Page until the whole post is made.
export async function postCarouselToFacebook({ imageUrls, caption }, env = process.env) {
  const token = env.META_PAGE_ACCESS_TOKEN;
  const page = env.FACEBOOK_PAGE_ID;
  const attached = {};
  for (const [index, imageUrl] of imageUrls.entries()) {
    const photo = await graph("POST", `${page}/photos`, { url: imageUrl, published: "false" }, token);
    attached[`attached_media[${index}]`] = JSON.stringify({ media_fbid: photo.id });
  }
  const post = await graph("POST", `${page}/feed`, { message: caption, ...attached }, token);
  return { id: post.id, url: `https://www.facebook.com/${post.id}` };
}

/** Facebook Page text post; returns { id, url }. Throws on any failure. */
export async function postTextToFacebook({ caption }, env = process.env) {
  const post = await graph("POST", `${env.FACEBOOK_PAGE_ID}/feed`, { message: caption }, env.META_PAGE_ACCESS_TOKEN);
  return { id: post.id, url: `https://www.facebook.com/${post.id}` };
}

/** Instagram single photo post from a public JPEG address; returns { id }. Throws on any failure. */
export async function postPhotoToInstagram({ imageUrl, caption }, env = process.env) {
  const token = env.META_PAGE_ACCESS_TOKEN;
  const igUser = env.INSTAGRAM_USER_ID;
  const container = await graph("POST", `${igUser}/media`, { image_url: imageUrl, caption }, token);
  const deadline = Date.now() + POLL_LIMIT_MS;
  for (;;) {
    const { status_code: status } = await graph("GET", container.id, { fields: "status_code" }, token);
    if (status === "FINISHED") break;
    if (status !== "IN_PROGRESS") throw new Error(`Instagram could not process the photo (${status}).`);
    if (Date.now() > deadline) throw new Error("Instagram was still processing the photo after 5 minutes.");
    await sleep(POLL_MS);
  }
  const published = await graph("POST", `${igUser}/media_publish`, { creation_id: container.id }, token);
  return { id: published.id };
}

/** Facebook Page photo post from a public JPEG address; returns { id, url }. Throws on any failure. */
export async function postPhotoToFacebook({ imageUrl, caption }, env = process.env) {
  const photo = await graph("POST", `${env.FACEBOOK_PAGE_ID}/photos`, { url: imageUrl, message: caption, published: "true" }, env.META_PAGE_ACCESS_TOKEN);
  const id = photo.post_id ?? photo.id;
  return { id, url: `https://www.facebook.com/${id}` };
}
