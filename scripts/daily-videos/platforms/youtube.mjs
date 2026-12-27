// Uploads a daily video to YouTube as a public Short through the YouTube Data
// API (videos.insert, resumable upload). Runs inside the GitHub workflow with
// the refresh token from scripts/daily-videos/youtube-auth.mjs.
//
// Google's audit page: uploads from unverified API projects are not limited to
// private, so no audit is needed for public uploads within the default quota.
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status";
const EDUCATION_CATEGORY = "27";

export const youtubeSecrets = ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"];

async function accessToken(env) {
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

/** Posts the video; returns { id, url }. Throws on any failure. */
export async function postToYouTube({ bytes, caption }, env = process.env) {
  const token = await accessToken(env);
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
      status: { privacyStatus: "public", selfDeclaredMadeForKids: caption.madeForKids, embeddable: true },
    }),
  });
  const location = start.headers.get("location");
  if (!start.ok || !location) {
    const data = await start.json().catch(() => ({}));
    throw new Error(`YouTube upload could not start: ${data.error?.message ?? start.status}`);
  }

  const upload = await fetch(location, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: bytes });
  const video = await upload.json().catch(() => ({}));
  if (!upload.ok || !video.id) throw new Error(`YouTube upload failed: ${video.error?.message ?? upload.status}`);
  return { id: video.id, url: `https://youtube.com/shorts/${video.id}` };
}
