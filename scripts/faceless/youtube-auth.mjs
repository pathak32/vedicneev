// One-time setup for the Vedic Maths Visuals channel, run on Hitesh's own
// computer (not in CI), from the vedicneev repo folder:
//   node scripts/faceless/youtube-auth.mjs <CLIENT_ID> <CLIENT_SECRET>
// Opens Google's consent page, catches the reply on localhost, then:
//  1. prints the name of the YouTube channel that was picked, so a wrong pick
//     shows at once;
//  2. saves the refresh token straight into the GitHub secret
//     YOUTUBE_VMV_REFRESH_TOKEN with the gh tool, so it is never shown.
//     (Without gh, it prints the token to save by hand.)
// Asks to upload videos and to read the channel's name (read-only), which the
// posting bot checks before every upload.
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";

const [clientId, clientSecret] = process.argv.slice(2);
if (!clientId || !clientSecret) {
  console.error("Usage: node scripts/faceless/youtube-auth.mjs <CLIENT_ID> <CLIENT_SECRET>");
  process.exit(1);
}

const PORT = 8765;
const SECRET = "YOUTUBE_VMV_REFRESH_TOKEN";
const REPO = "pathak32/vedicneev";
const redirectUri = `http://127.0.0.1:${PORT}`;
const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: "code",
  scope: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
  access_type: "offline",
  prompt: "consent",
})}`;

const server = createServer(async (request, response) => {
  const code = new URL(request.url ?? "/", redirectUri).searchParams.get("code");
  if (!code) {
    response.end("No code in this request. Close this tab and try again.");
    return;
  }
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
  });
  const data = await tokenResponse.json();
  response.end(data.refresh_token ? "Done. Go back to the terminal." : "Something went wrong. Check the terminal.");
  server.close();
  if (!data.refresh_token) {
    console.error("No refresh token came back:", data.error_description ?? data.error ?? data);
    process.exit(1);
  }

  const me = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
    headers: { Authorization: `Bearer ${data.access_token}` },
  }).then((r) => r.json()).catch(() => ({}));
  const name = me.items?.[0]?.snippet?.title;
  console.log(`\nChannel picked: ${name ? `"${name}"` : "(could not read the name)"}`);

  const gh = spawnSync("gh", ["secret", "set", SECRET, "--repo", REPO], { input: data.refresh_token, encoding: "utf8" });
  if (gh.status === 0) {
    console.log(`Saved as the GitHub secret ${SECRET}. Nothing else to copy.`);
  } else {
    console.log(`\nCould not save it with gh. Save this as the GitHub secret ${SECRET} (don't share it):\n`);
    console.log(data.refresh_token);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Open this link, choose the account that owns Vedic Maths Visuals, pick that channel, and allow access:\n");
  console.log(authUrl);
});
