// Check-only run: confirms the YouTube, Instagram and Facebook secrets work and
// prints which channel, Page and Instagram account the bot would post to.
// It posts nothing and changes nothing. Run it from the workflow
// (mode: check) or locally with the same environment variables.
import { graph } from "./platforms/meta.mjs";
import { youtubeAccessToken, youtubeSecrets } from "./platforms/youtube.mjs";

const NEEDED_META_SCOPES = ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "instagram_basic", "instagram_content_publish"];
const env = process.env;
const missing = (names) => names.filter((name) => !env[name]);
let failures = 0;

async function step(label, run) {
  try {
    console.log(`OK   ${label}: ${await run()}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${label}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// YouTube: the refresh token must work and carry the upload scope.
if (missing(youtubeSecrets).length) {
  console.log(`SKIP YouTube: secrets not set (${missing(youtubeSecrets).join(", ")})`);
} else {
  await step("YouTube sign-in", async () => {
    const token = await youtubeAccessToken(env);
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`);
    const info = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`token check failed (${response.status})`);
    if (!String(info.scope ?? "").includes("youtube.upload")) throw new Error("the token is missing the youtube.upload scope; run youtube-auth.mjs again");
    return "refresh token works and can upload";
  });
  // Opens an upload session without sending any video, so YouTube says now
  // whether this account may upload (for example, it has no channel yet).
  // The session is left unused and expires; nothing is posted.
  await step("YouTube upload permission", async () => {
    const token = await youtubeAccessToken(env);
    const response = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": "1000" },
      body: JSON.stringify({ snippet: { title: "upload check", categoryId: "27" }, status: { privacyStatus: "private", selfDeclaredMadeForKids: false } }),
    });
    if (response.ok && response.headers.get("location")) return "YouTube accepts uploads from this account";
    const data = await response.json().catch(() => ({}));
    const reason = data.error?.errors?.[0]?.reason;
    throw new Error(`${response.status} ${data.error?.message ?? ""}${reason ? ` (${reason})` : ""}`);
  });
}

// Meta: the Page token must be valid, not expiring, hold the permissions,
// and reach the Page and the Instagram account named in the secrets.
const token = env.META_PAGE_ACCESS_TOKEN;
if (!token) {
  console.log("SKIP Instagram and Facebook: META_PAGE_ACCESS_TOKEN not set");
} else {
  await step("Meta token", async () => {
    const { data } = await graph("GET", "debug_token", { input_token: token }, token);
    if (!data?.is_valid) throw new Error("the token is not valid; run meta-token.mjs again");
    const lacking = NEEDED_META_SCOPES.filter((scope) => !(data.scopes ?? []).includes(scope));
    if (lacking.length) throw new Error(`the token is missing ${lacking.join(", ")}; tick them in Graph API Explorer and run meta-token.mjs again`);
    if (data.type !== "PAGE") throw new Error(`this is a ${data.type} token, not a Page token; use the one meta-token.mjs prints`);
    const expires = data.expires_at ? new Date(data.expires_at * 1000).toISOString().slice(0, 10) : "never";
    return `valid Page token, expires ${expires}`;
  });
  if (env.FACEBOOK_PAGE_ID) {
    await step("Facebook Page", async () => {
      const page = await graph("GET", env.FACEBOOK_PAGE_ID, { fields: "name,link" }, token);
      return `${page.name} (${page.link ?? "no link"})`;
    });
  } else {
    console.log("SKIP Facebook: FACEBOOK_PAGE_ID not set");
  }
  if (env.INSTAGRAM_USER_ID) {
    await step("Instagram account", async () => {
      const ig = await graph("GET", env.INSTAGRAM_USER_ID, { fields: "username" }, token);
      return `@${ig.username}`;
    });
    await step("Instagram posting limit", async () => {
      const { data } = await graph("GET", `${env.INSTAGRAM_USER_ID}/content_publishing_limit`, { fields: "quota_usage,config" }, token);
      const usage = data?.[0];
      return `${usage?.quota_usage ?? "?"} of ${usage?.config?.quota_total ?? "?"} posts used in the last 24 hours`;
    });
  } else {
    console.log("SKIP Instagram: INSTAGRAM_USER_ID not set");
  }
}

// Read-only look at what has already been posted, as the platforms report it.
if (token) {
  const { readFileSync } = await import("node:fs");
  const queue = JSON.parse(readFileSync("daily-videos/queue.json", "utf8"));
  for (const entry of queue.entries ?? []) {
    const ig = entry.posted?.instagram;
    if (ig?.status === "posted" && ig.id) {
      await step(`Instagram post ${entry.id}`, async () => {
        const media = await graph("GET", ig.id, { fields: "permalink,media_product_type,username" }, token);
        return `${media.media_product_type} by @${media.username}: ${media.permalink}`;
      });
    }
    const fb = entry.posted?.facebook;
    if (fb?.status === "posted" && fb.id) {
      await step(`Facebook post ${entry.id}`, async () => {
        const video = await graph("GET", fb.id, { fields: "permalink_url,published,status,from" }, token);
        return `${video.status?.video_status ?? "?"}, published ${video.published}, Page ${video.from?.name ?? "?"}: https://www.facebook.com${video.permalink_url ?? ""}`;
      });
    }
  }
}

console.log(failures ? `\n${failures} check(s) failed. Nothing was posted.` : "\nAll set checks passed. Nothing was posted.");
process.exit(failures ? 1 : 0);
