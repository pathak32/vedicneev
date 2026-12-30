// Uploads a daily video to YouTube as a Short through the YouTube Data API
// (videos.insert, resumable upload). Public unless the caption sets privacy to
// "unlisted" or "private". Runs inside the GitHub workflow with the refresh
// token from scripts/daily-videos/youtube-auth.mjs.
//
// Since Nov 2, 2026, uploads from unverified API projects are no longer
// limited to private (YouTube API revision history), so no audit is needed.
// videos.insert has its own quota of 100 calls a day.
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status";
const EDUCATION_CATEGORY = "27";
const THUMBNAIL_URL = "https://www.googleapis.com/upload/youtube/v3/thumbnails/set";
const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;

export const youtubeSecrets = ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"];

export async function youtubeAccessToken(env) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.YOUTUBE_CLIENT_ID,
      client_secret: env.YOUTUBE_CLIENT_SECRET,
      refresh_token: env.YOUTUBE_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new Error(`YouTube sign-in failed: ${data.error_description ?? data.error ?? response.status}. Make a new refresh token with youtube-auth.mjs.`);
  }
  return data.access_token;
}

/**
 * Sets a custom thumbnail. YouTube allows this only on channels it has
 * verified (and for Shorts, so far only some channels), so a refusal is
 * returned as text, never thrown: the Short is already up, and its first half
 * second is the cover anyway (add-cover.mjs).
 */
async function setThumbnail(token, videoId, cover) {
  if (cover.byteLength > THUMBNAIL_MAX_BYTES) return "cover is larger than YouTube's 2 MB limit";
  try {
    const response = await fetch(`${THUMBNAIL_URL}?videoId=${encodeURIComponent(videoId)}&uploadType=media`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "image/jpeg" },
      body: cover,
    });
    if (response.ok) return null;
    const data = await response.json().catch(() => ({}));
    return data.error?.message ?? `HTTP ${response.status}`;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Posts the video; returns { id, url }. Throws on any failure of the upload itself. */
export async function postToYouTube({ bytes, caption, cover }, env = process.env) {
  const token = await youtubeAccessToken(env);
  const start = await fetch(UPLOAD_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": "video/mp4",
      "X-Upload-Content-Length": String(bytes.byteLength),
    },
    body: JSON.stringify({
      snippet: { title: caption.title, description: caption.description, categoryId: EDUCATION_CATEGORY },
      status: { privacyStatus: caption.privacy ?? "public", selfDeclaredMadeForKids: caption.madeForKids, embeddable: true },
    }),
  });
  const location = start.headers.get("location");
  if (!start.ok || !location) {
    const data = await start.json().catch(() => ({}));
    const reason = data.error?.errors?.[0]?.reason;
    throw new Error(`YouTube upload could not start: ${data.error?.message ?? start.status}${reason ? ` (${reason})` : ""}`);
  }

  const upload = await fetch(location, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: bytes });
  const video = await upload.json().catch(() => ({}));
  if (!upload.ok || !video.id) throw new Error(`YouTube upload failed: ${video.error?.message ?? upload.status}`);
  const thumbnailError = cover ? await setThumbnail(token, video.id, cover) : null;
  return {
    id: video.id,
    url: `https://youtube.com/shorts/${video.id}`,
    privacy: video.status?.privacyStatus,
    channel: video.snippet?.channelTitle,
    ...(cover ? { thumbnail: thumbnailError ? `not set: ${thumbnailError}` : "set" } : {}),
  };
}
