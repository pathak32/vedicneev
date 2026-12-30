// Run by .github/workflows/publish-daily-videos.yml. Posts at most one
// approved, due video per platform per run, and records every attempt in
// daily-videos/queue.json with a commit, so nothing posts twice.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

import { postCarouselToFacebook, postCarouselToInstagram, postTextToFacebook, postToFacebook, postToInstagram, facebookSecrets, instagramSecrets } from "./platforms/meta.mjs";
import { postToYouTube, youtubeSecrets } from "./platforms/youtube.mjs";
import { PLATFORMS, nextDue, postProblem } from "./queue.mjs";

const QUEUE_PATH = "daily-videos/queue.json";
const LINKEDIN_ENDPOINT = "https://www.vedicneev.com/api/cron/publish-daily-video";

// YouTube, Instagram and Facebook are posted straight from this workflow with
// their own GitHub secrets; a platform whose secrets aren't set is skipped.
const DIRECT = {
  youtube: { secrets: youtubeSecrets, post: postToYouTube },
  instagram: { secrets: instagramSecrets, post: postToInstagram },
  facebook: { secrets: facebookSecrets, post: postToFacebook },
};

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const readQueue = () => JSON.parse(readFileSync(QUEUE_PATH, "utf8"));
const saveQueue = (queue, message) => {
  writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + "\n");
  git("add", QUEUE_PATH);
  git("commit", "-m", message);
  // Someone may have pushed while this run was posting; replay on top.
  git("pull", "--rebase", "--quiet");
  git("push");
};

const secret = process.env.CRON_SECRET;
const isSetUp = (platform) =>
  platform === "linkedin" ? Boolean(secret) : DIRECT[platform].secrets.every((name) => Boolean(process.env[name]));

async function postLinkedIn(entry, commit) {
  const response = await fetch(LINKEDIN_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify(
      entry.type === "text"
        ? { kind: "text", caption: entry.captions.linkedin, firstComment: entry.firstComment?.linkedin }
        : { videoPath: entry.video, commit, caption: entry.captions.linkedin, title: entry.title, firstComment: entry.firstComment?.linkedin }
    ),
    signal: AbortSignal.timeout(90_000),
  });
  const data = await response.json().catch(() => ({}));
  return response.ok && data.success
    ? { status: "posted", postUrn: data.postUrn ?? null, commentUrn: data.commentUrn ?? null, ...(data.commentError ? { commentError: data.commentError } : {}) }
    : { status: "failed", error: data.error ?? `HTTP ${response.status}` };
}

let failed = false;
for (const platform of PLATFORMS) {
  if (!isSetUp(platform)) {
    console.log(`${platform}: not set up yet (its secrets are missing), skipped.`);
    continue;
  }
  const queue = readQueue();
  const entry = nextDue(queue, platform);
  if (!entry) {
    console.log(`${platform}: nothing approved and due.`);
    continue;
  }

  // A bad caption or video path is stopped before anything is recorded, so it
  // can be fixed in queue.json and picked up by the next run.
  const problem = postProblem(entry, platform);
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
    if (platform === "linkedin") {
      result = await postLinkedIn(entry, commit);
    } else if (entry.type === "carousel" || entry.type === "text") {
      // Instagram and Facebook fetch the slides from their public GitHub address at this commit.
      const repo = process.env.GITHUB_REPOSITORY;
      if (entry.type === "carousel" && !repo) throw new Error("GITHUB_REPOSITORY is not set, so the slides have no public address.");
      const imageUrls = (entry.images ?? []).map((path) => `https://raw.githubusercontent.com/${repo}/${commit}/${path}`);
      const caption = entry.captions[platform];
      const posted =
        entry.type === "text"
          ? await postTextToFacebook({ caption })
          : platform === "instagram"
            ? await postCarouselToInstagram({ imageUrls, caption })
            : await postCarouselToFacebook({ imageUrls, caption });
      result = { status: "posted", id: posted.id, ...(posted.url ? { url: posted.url } : {}) };
    } else {
      const bytes = readFileSync(entry.video);
      // The repo is public, so the video at this commit has a public address
      // that Instagram can fetch if Meta's direct upload refuses the file.
      const repo = process.env.GITHUB_REPOSITORY;
      const videoUrl = repo ? `https://raw.githubusercontent.com/${repo}/${commit}/${entry.video}` : undefined;
      // The cover JPEG: Instagram fetches it by address, YouTube gets the bytes.
      // Facebook and LinkedIn show the video's first half second, which is the cover.
      const coverUrl = entry.cover && repo ? `https://raw.githubusercontent.com/${repo}/${commit}/${entry.cover}` : undefined;
      const cover = entry.cover ? readFileSync(entry.cover) : undefined;
      const posted = await DIRECT[platform].post({ bytes, caption: entry.captions[platform], videoUrl, coverUrl, cover });
      result = { status: "posted", id: posted.id, ...(posted.url ? { url: posted.url } : {}), ...(posted.privacy ? { privacy: posted.privacy } : {}), ...(posted.channel ? { channel: posted.channel } : {}), ...(posted.thumbnail ? { thumbnail: posted.thumbnail } : {}) };
    }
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
