import { NextResponse } from "next/server";

import { isValidCommit, isValidImagePath, isValidVideoPath } from "@/lib/linkedin/dailyVideo";
import { addLinkedInComment, publishLinkedInPost, publishLinkedInVideoPost } from "@/lib/linkedin/linkedinService";

/**
 * Posts one daily status video to LinkedIn. Called only by the
 * "Publish daily videos" GitHub workflow (scripts/daily-videos/publish.mjs),
 * which decides what is due and approved and records the result back in
 * daily-videos/queue.json. This route only uploads and posts.
 *
 * The video is read from this public repository at an exact commit, so the
 * route can only ever post a file that was committed under daily-videos/.
 * With kind "text" it posts the caption alone, with no video. With kind
 * "image" it posts the caption with one committed .jpg (a blog photo post).
 */
export const dynamic = "force-dynamic";
// Upload plus LinkedIn's processing wait can take most of a minute.
export const maxDuration = 60;

const REPO_RAW_BASE = "https://raw.githubusercontent.com/pathak32/vedicneev";
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_CAPTION_CHARS = 3000; // LinkedIn's limit for post text.
const MAX_COMMENT_CHARS = 1250; // LinkedIn's limit for comment text.

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured on the server." }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const { kind, videoPath, imagePath, altText, commit, caption, title, firstComment } = (body ?? {}) as Record<string, unknown>;
  const textOnly = kind === "text";
  const image = kind === "image";

  if (image && !isValidImagePath(imagePath)) return NextResponse.json({ error: "imagePath must be a .jpg under daily-videos/." }, { status: 400 });
  if (!textOnly && !image && !isValidVideoPath(videoPath)) return NextResponse.json({ error: "videoPath must be an .mp4 under daily-videos/." }, { status: 400 });
  if (!textOnly && !isValidCommit(commit)) return NextResponse.json({ error: "commit must be a full commit SHA." }, { status: 400 });
  if (typeof caption !== "string" || caption.trim() === "" || caption.length > MAX_CAPTION_CHARS) {
    return NextResponse.json({ error: `caption must be 1 to ${MAX_CAPTION_CHARS} characters.` }, { status: 400 });
  }
  if (firstComment !== undefined && (typeof firstComment !== "string" || firstComment.trim() === "" || firstComment.length > MAX_COMMENT_CHARS)) {
    return NextResponse.json({ error: `firstComment must be 1 to ${MAX_COMMENT_CHARS} characters.` }, { status: 400 });
  }
  if (textOnly) return finish(await publishLinkedInPost(caption), firstComment);

  if (image) {
    const imageResponse = await fetch(`${REPO_RAW_BASE}/${commit}/${imagePath}`, { cache: "no-store" });
    if (!imageResponse.ok) {
      return NextResponse.json({ error: `Could not read the image from the repo (${imageResponse.status}).` }, { status: 502 });
    }
    const bytes = new Uint8Array(await imageResponse.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "The image is empty or larger than 8 MB." }, { status: 400 });
    }
    const alt = typeof altText === "string" && altText.trim() !== "" ? altText.slice(0, 300) : "Vedic Neev blog tip";
    return finish(await publishLinkedInPost(caption, { bytes, altText: alt }), firstComment);
  }

  const videoTitle = typeof title === "string" && title.trim() !== "" ? title.slice(0, 200) : "VedicMindAI";

  const videoResponse = await fetch(`${REPO_RAW_BASE}/${commit}/${videoPath}`, { cache: "no-store" });
  if (!videoResponse.ok) {
    return NextResponse.json({ error: `Could not read the video from the repo (${videoResponse.status}).` }, { status: 502 });
  }
  const bytes = new Uint8Array(await videoResponse.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: "The video is empty or larger than 100 MB." }, { status: 400 });
  }

  return finish(await publishLinkedInVideoPost(caption, { bytes, title: videoTitle }), firstComment);
}

async function finish(result: Awaited<ReturnType<typeof publishLinkedInPost>>, firstComment: unknown) {
  if (!result.success) {
    return NextResponse.json(
      {
        success: false,
        tokenExpired: Boolean(result.tokenExpired),
        error: result.tokenExpired ? "LinkedIn access token expired or revoked. Generate a new LINKEDIN_ACCESS_TOKEN and redeploy." : result.error,
      },
      { status: 502 }
    );
  }

  // The link comment goes under the post. If it fails, the post still counts
  // as posted (it is live), and the error is passed back to be recorded.
  if (typeof firstComment === "string" && result.postUrn) {
    const comment = await addLinkedInComment(result.postUrn, firstComment);
    return NextResponse.json({
      success: true,
      postUrn: result.postUrn,
      ...(result.imageSkipped ? { imageSkipped: true } : {}),
      commentUrn: comment.commentUrn,
      ...(comment.success ? {} : { commentError: comment.error }),
    });
  }

  return NextResponse.json({ success: true, postUrn: result.postUrn, ...(result.imageSkipped ? { imageSkipped: true } : {}) });
}
