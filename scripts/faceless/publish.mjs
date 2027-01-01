// Posts the faceless channel's videos (faceless-channel/queue.json) to its own
// YouTube channel. Run by .github/workflows/faceless-publish.yml.
//
//   node scripts/faceless/publish.mjs dry      what would post next; no secrets, no network
//   node scripts/faceless/publish.mjs check    signs in and names the channel; posts nothing
//   node scripts/faceless/publish.mjs publish  posts one approved, due video
//
// Uses YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET (shared with the main
// channel) and YOUTUBE_VMV_REFRESH_TOKEN (this channel only). Before any
// upload it checks that the signed-in channel's name is the one in
// faceless-channel/channel.json, so these videos never land on another
// channel. Each attempt is committed to the queue first, so nothing posts twice.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { postToYouTube, youtubeAccessToken } from "../daily-videos/platforms/youtube.mjs";

const QUEUE_PATH = "faceless-channel/queue.json";
const CHANNEL = JSON.parse(readFileSync("faceless-channel/channel.json", "utf8"));
const VIDEO_PATH = /^faceless-channel\/videos\/[a-z0-9-]+\.mp4$/;
const THUMB_PATH = /^faceless-channel\/videos\/[a-z0-9-]+\.jpg$/;
const SECRETS = ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_VMV_REFRESH_TOKEN"];

const mode = process.argv[2] ?? "dry";
if (!["dry", "check", "publish"].includes(mode)) throw new Error(`unknown mode ${mode}: use dry, check or publish`);

const readQueue = () => JSON.parse(readFileSync(QUEUE_PATH, "utf8"));
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const saveQueue = (queue, message) => {
  writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + "\n");
  git("add", QUEUE_PATH);
  git("commit", "-m", message);
  git("pull", "--rebase", "--quiet");
  git("push");
};

/** The first approved video whose time has come and that was never tried. */
export function nextDue(queue, now = Date.now()) {
  return queue.videos.find((v) => v.approved === true && v.postAfter && Date.parse(v.postAfter) <= now && !v.posted) ?? null;
}

/** Why this entry must not be posted, or null. */
export function problem(v) {
  if (!VIDEO_PATH.test(v.video ?? "")) return `video path ${v.video} is not a faceless-channel video`;
  if (!existsSync(v.video)) return `video file ${v.video} is missing`;
  if (v.thumb && !THUMB_PATH.test(v.thumb)) return `thumbnail path ${v.thumb} is not a faceless-channel image`;
  const c = v.captions ?? {};
  if (!c.title || c.title.length > 100) return "title missing or over 100 characters";
  if (/[<>]/.test(c.title + (c.description ?? ""))) return "YouTube refuses < and > in a title or description";
  if (!(c.description ?? "").includes(CHANNEL.site)) return `description lacks ${CHANNEL.site}`;
  if (typeof c.madeForKids !== "boolean") return "madeForKids must be true or false";
  return null;
}

const env = { ...process.env, YOUTUBE_REFRESH_TOKEN: process.env.YOUTUBE_VMV_REFRESH_TOKEN };

async function signedInChannel() {
  const token = await youtubeAccessToken(env);
  const res = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`could not read the channel: ${data.error?.message ?? res.status}`);
  if (!data.items?.length) {
    // Signed in, but this Google account has no channel of its own: usually the
    // channel is a Brand Account and the Google account was picked instead.
    console.log(`the signed-in account has no YouTube channel (results: ${data.pageInfo?.totalResults ?? 0})`);
    return null;
  }
  channelId = data.items[0].id;
  return data.items[0].snippet?.title ?? `(channel ${channelId} with no name)`;
}
let channelId = null;

const queue = readQueue();
const waiting = queue.videos.filter((v) => !v.posted);
console.log(`queue: ${queue.videos.length} video(s), ${waiting.length} not posted, ${waiting.filter((v) => !v.approved).length} waiting for the check`);
const entry = nextDue(queue);
if (entry) console.log(`next to post: ${entry.id} "${entry.captions.title}"${problem(entry) ? ` - PROBLEM: ${problem(entry)}` : ""}`);
else console.log("next to post: none (nothing approved and due)");

if (mode === "dry") process.exit(0);

const missing = SECRETS.filter((name) => !process.env[name]);
if (missing.length) {
  console.log(`not set up yet: missing secret(s) ${missing.join(", ")}. Nothing posted.`);
  if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Secrets missing::${missing.join(", ")}`);
  process.exit(mode === "check" ? 1 : 0);
}

const channel = await signedInChannel();
const rightChannel = channel === CHANNEL.name;
const line = `signed in to YouTube channel: "${channel}"${rightChannel ? " (matches)" : ` - does NOT match "${CHANNEL.name}" in faceless-channel/channel.json`}`;
console.log(line);
if (channelId) console.log(`channel id: ${channelId}, subscribe link: https://www.youtube.com/channel/${channelId}?sub_confirmation=1`);
// In GitHub Actions, also show it as a note on the run, so it can be read without the log.
if (process.env.GITHUB_ACTIONS) console.log(`::${rightChannel ? "notice" : "error"} title=YouTube channel::${line}`);
if (mode === "check") {
  // Read the latest posted video back from YouTube, as it shows on the channel.
  const last = [...queue.videos].reverse().find((v) => v.posted?.status === "posted");
  if (rightChannel && last) {
    const token = await youtubeAccessToken(env);
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,status,contentDetails&id=${last.posted.id}`, { headers: { Authorization: `Bearer ${token}` } });
    const item = (await res.json().catch(() => ({}))).items?.[0];
    if (!item) console.log(`read back ${last.id}: not found on YouTube`);
    else {
      console.log(`read back ${last.id}: on channel "${item.snippet.channelTitle}", ${item.status.privacyStatus}, upload ${item.status.uploadStatus}, ${item.contentDetails.duration}`);
      console.log(`  title: ${item.snippet.title}`);
      console.log(`  description:\n${item.snippet.description.replace(/^/gm, "    ")}`);
    }
  }
  process.exit(rightChannel ? 0 : 1);
}

if (!rightChannel) throw new Error("not posting: the token belongs to another channel (or the name in channel.json is spelt differently)");
if (!entry) process.exit(0);
const bad = problem(entry) ?? (!channelId && entry.captions.description.includes("{SUBSCRIBE}") ? "no channel id for the subscribe link" : null);
if (bad) throw new Error(`${entry.id} not sent: ${bad}`);

entry.posted = { status: "sending", at: new Date().toISOString() };
saveQueue(queue, `chore(faceless): send ${entry.id} to YouTube`);
let result;
try {
  const bytes = readFileSync(entry.video);
  const cover = entry.thumb && existsSync(entry.thumb) ? readFileSync(entry.thumb) : undefined;
  // The description's {SUBSCRIBE} becomes this channel's own subscribe link.
  const subscribe = `https://www.youtube.com/channel/${channelId}?sub_confirmation=1`;
  const caption = { ...entry.captions, description: entry.captions.description.replaceAll("{SUBSCRIBE}", subscribe) };
  const posted = await postToYouTube({ bytes, caption, cover }, env);
  const url = entry.format === "long" ? `https://www.youtube.com/watch?v=${posted.id}` : posted.url;
  result = { status: "posted", id: posted.id, url, ...(posted.thumbnail ? { thumbnail: posted.thumbnail } : {}) };
} catch (error) {
  result = { status: "failed", error: error instanceof Error ? error.message : String(error) };
}
const latest = readQueue();
latest.videos.find((v) => v.id === entry.id).posted = { ...result, at: new Date().toISOString() };
saveQueue(latest, `chore(faceless): ${entry.id} ${result.status} on YouTube`);
console.log(`${entry.id}: ${result.status}${result.url ? ` ${result.url}` : ""}${result.error ? ` (${result.error})` : ""}`);
if (result.status !== "posted") process.exit(1);
