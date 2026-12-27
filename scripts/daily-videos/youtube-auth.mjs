// One-time setup, run on Hitesh's own computer (not in CI):
//   node scripts/daily-videos/youtube-auth.mjs <CLIENT_ID> <CLIENT_SECRET>
// Opens Google's consent page for the YouTube channel, catches the reply on
// localhost and prints a refresh token to save as the GitHub secret
// YOUTUBE_REFRESH_TOKEN. Asks only for permission to upload videos.
import { createServer } from "node:http";

const [clientId, clientSecret] = process.argv.slice(2);
if (!clientId || !clientSecret) {
  console.error("Usage: node scripts/daily-videos/youtube-auth.mjs <CLIENT_ID> <CLIENT_SECRET>");
  process.exit(1);
}

const PORT = 8765;
const redirectUri = `http://127.0.0.1:${PORT}`;
const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: "code",
  scope: "https://www.googleapis.com/auth/youtube.upload",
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
  if (data.refresh_token) {
    console.log("\nYOUTUBE_REFRESH_TOKEN (save it as a GitHub secret, don't share it):\n");
    console.log(data.refresh_token);
  } else {
    console.error("No refresh token came back:", data.error_description ?? data.error ?? data);
  }
  server.close();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Open this link, choose the account that owns your YouTube channel, and allow access:\n");
  console.log(authUrl);
});
