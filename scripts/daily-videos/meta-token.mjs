// One-time setup, run on Hitesh's own computer (not in CI):
//   node scripts/daily-videos/meta-token.mjs <APP_ID> <APP_SECRET> <SHORT_USER_TOKEN>
// Turns the short-lived user token from Graph API Explorer into a Page access
// token that doesn't expire, and prints the Page ID and the linked Instagram
// account ID. Save the three printed values as GitHub secrets.
const GRAPH = "https://graph.facebook.com/v26.0";
const [appId, appSecret, shortToken] = process.argv.slice(2);
if (!appId || !appSecret || !shortToken) {
  console.error("Usage: node scripts/daily-videos/meta-token.mjs <APP_ID> <APP_SECRET> <SHORT_USER_TOKEN>");
  process.exit(1);
}

async function get(path, params) {
  const response = await fetch(`${GRAPH}/${path}?${new URLSearchParams(params)}`);
  const data = await response.json();
  if (data.error) throw new Error(data.error.message);
  return data;
}

// A Page token fetched with a long-lived user token has no expiry.
const { access_token: longToken } = await get("oauth/access_token", {
  grant_type: "fb_exchange_token",
  client_id: appId,
  client_secret: appSecret,
  fb_exchange_token: shortToken,
});
const { data: pages } = await get("me/accounts", { fields: "id,name,access_token,instagram_business_account{id,username}", access_token: longToken });
if (!pages?.length) throw new Error("No Facebook Pages found. Check that you picked your Page when allowing access.");

for (const page of pages) {
  console.log(`\nPage: ${page.name}`);
  console.log(`  FACEBOOK_PAGE_ID = ${page.id}`);
  console.log(`  INSTAGRAM_USER_ID = ${page.instagram_business_account?.id ?? "(no Instagram professional account linked to this Page)"}`);
  if (page.instagram_business_account?.username) console.log(`  Instagram: @${page.instagram_business_account.username}`);
  console.log(`  META_PAGE_ACCESS_TOKEN = ${page.access_token}`);
}
console.log("\nSave the values for the Page you post to as GitHub secrets. Don't share the token.");
