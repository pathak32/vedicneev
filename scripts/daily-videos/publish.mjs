// Run by .github/workflows/publish-daily-videos.yml. Posts at most one
// approved, due video per platform per run, and records every attempt in
// daily-videos/queue.json with a commit, so nothing posts twice.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

import { PLATFORMS, linkedinProblem, nextDue } from "./queue.mjs";

const QUEUE_PATH = "daily-videos/queue.json";
const ENDPOINTS = { linkedin: "https://www.vedicneev.com/api/cron/publish-daily-video" };

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const readQueue = () => JSON.parse(readFileSync(QUEUE_PATH, "utf8"));
const saveQueue = (queue, message) => {
  writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + "\n");
  git("add", QUEUE_PATH);
  git("commit", "-m", message);
  git("push");
};

const secret = process.env.CRON_SECRET;
if (!secret) throw new Error("CRON_SECRET is not set.");

let failed = false;
for (const platform of PLATFORMS) {
  const queue = readQueue();
  const entry = nextDue(queue, platform);
  if (!entry) {
    console.log(`${platform}: nothing approved and due.`);
    continue;
  }

  // A caption LinkedIn would cut before the link is stopped before anything is
  // recorded, so it can be fixed in queue.json and picked up by the next run.
  const problem = platform === "linkedin" ? linkedinProblem(entry) : null;
  if (problem) {
    console.error(`${platform}: ${entry.id} not sent: ${problem}.`);
    failed = true;
    continue;
  }

  // Record the attempt before calling out, so a crash can never lead to a second post.
  entry.posted = { ...entry.posted, [platform]: { status: "sending", at: new Date().toISOString() } };
  saveQueue(queue, `chore(daily-videos): send ${entry.id} to ${platform}`);
  const commit = git("rev-parse", "HEAD");

  let result;
  try {
    const response = await fetch(ENDPOINTS[platform], {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ videoPath: entry.video, commit, caption: entry.captions[platform], title: entry.title, firstComment: entry.firstComment?.[platform] }),
      signal: AbortSignal.timeout(90_000),
    });
    const data = await response.json().catch(() => ({}));
    result = response.ok && data.success
      ? { status: "posted", postUrn: data.postUrn ?? null, commentUrn: data.commentUrn ?? null, ...(data.commentError ? { commentError: data.commentError } : {}) }
      : { status: "failed", error: data.error ?? `HTTP ${response.status}` };
  } catch (error) {
    // A timeout may still have posted, so this is recorded as failed and never retried automatically.
    result = { status: "failed", error: error instanceof Error ? error.message : String(error) };
  }

  const latest = readQueue();
  const saved = latest.entries.find((e) => e.id === entry.id);
  saved.posted = { ...saved.posted, [platform]: { ...result, at: new Date().toISOString() } };
  saveQueue(latest, `chore(daily-videos): ${entry.id} ${result.status} on ${platform}`);
  console.log(`${platform}: ${entry.id} ${result.status}${result.error ? ` (${result.error})` : ""}`);
  if (result.status !== "posted") failed = true;
  // The video is up but its link comment isn't: the run goes red so Hitesh hears, and nothing reposts.
  if (result.commentError) {
    console.error(`${platform}: ${entry.id} posted, but the link comment failed (${result.commentError}).`);
    failed = true;
  }
}

// A red run makes GitHub email Hitesh when a post fails.
if (failed) process.exit(1);
