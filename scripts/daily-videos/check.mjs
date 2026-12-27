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

console.log(failures ? `\n${failures} check(s) failed. Nothing was posted.` : "\nAll set checks passed. Nothing was posted.");
process.exit(failures ? 1 : 0);
