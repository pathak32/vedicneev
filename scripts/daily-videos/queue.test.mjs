import assert from "node:assert/strict";
import { test } from "node:test";

import { captionProblem, isQueueVideoPath, linkedinProblem, nextDue } from "./queue.mjs";

const base = { video: "daily-videos/x.mp4", captions: { linkedin: "hi" }, postAfter: "2026-12-27T03:30:00Z" };
const now = new Date("2026-12-27T04:00:00Z");

test("skips entries without Hitesh's approval", () => {
  assert.equal(nextDue({ entries: [{ ...base, id: "a", approved: false }] }, "linkedin", now), null);
});

test("skips entries that are not due yet", () => {
  assert.equal(nextDue({ entries: [{ ...base, id: "a", approved: true, postAfter: "2026-12-27T12:30:00Z" }] }, "linkedin", now), null);
});

test("never retries an earlier attempt, even a failed one", () => {
  const entry = { ...base, id: "a", approved: true, posted: { linkedin: { status: "failed" } } };
  assert.equal(nextDue({ entries: [entry] }, "linkedin", now), null);
});

test("picks the first approved, due, unposted entry", () => {
  const queue = { entries: [{ ...base, id: "a", approved: false }, { ...base, id: "b", approved: true }, { ...base, id: "c", approved: true }] };
  assert.equal(nextDue(queue, "linkedin", now).id, "b");
});

const good = {
  captions: { linkedin: "Maths 10x fast 👉 vedicmindai.in\n\n45 × 11 = 495, sirf 2 second mein!" },
  firstComment: { linkedin: "Free try karein 👉 https://vedicmindai.in" },
};

test("accepts a short first line with the link and a link comment", () => {
  assert.equal(linkedinProblem(good), null);
});

test("rejects a first line without the link or too long to show", () => {
  assert.match(linkedinProblem({ ...good, captions: { linkedin: "45 × 11 = 495\nvedicmindai.in" } }), /must include/);
  assert.match(linkedinProblem({ ...good, captions: { linkedin: "45 × 11 = 495, sirf 2 second mein! 👉 vedicmindai.in" } }), /characters/);
});

test("requires a first comment with the full link", () => {
  assert.match(linkedinProblem({ captions: good.captions }), /firstComment/);
  assert.match(linkedinProblem({ ...good, firstComment: { linkedin: "vedicmindai.in" } }), /firstComment/);
});


const yt = { title: "45 × 11 in 2 seconds #Shorts", description: "Free try karein 👉 https://vedicmindai.in", madeForKids: false };

test("checks YouTube title, description link and the made-for-kids choice", () => {
  assert.equal(captionProblem({ captions: { youtube: yt } }, "youtube"), null);
  assert.match(captionProblem({ captions: { youtube: { ...yt, madeForKids: undefined } } }, "youtube"), /madeForKids/);
  assert.match(captionProblem({ captions: { youtube: { ...yt, title: "a < b" } } }, "youtube"), /< or >/);
  assert.match(captionProblem({ captions: { youtube: { ...yt, description: "no link" } } }, "youtube"), /must include/);
  assert.match(captionProblem({ captions: { youtube: { ...yt, title: "x".repeat(101) } } }, "youtube"), /title/);
  assert.equal(captionProblem({ captions: { youtube: { ...yt, privacy: "unlisted" } } }, "youtube"), null);
  assert.match(captionProblem({ captions: { youtube: { ...yt, privacy: "hidden" } } }, "youtube"), /privacy/);
});

test("checks Instagram length and hashtag count, and Facebook text", () => {
  assert.equal(captionProblem({ captions: { instagram: "Link bio mein 👆 #vedicmaths" } }, "instagram"), null);
  assert.match(captionProblem({ captions: { instagram: Array.from({ length: 31 }, (_, i) => `#t${i}`).join(" ") } }, "instagram"), /hashtags/);
  assert.equal(captionProblem({ captions: { facebook: "Free try karein 👉 https://vedicmindai.in" } }, "facebook"), null);
  assert.match(captionProblem({ captions: { facebook: "" } }, "facebook"), /must be text/);
});

test("allows only videos under daily-videos/", () => {
  assert.equal(isQueueVideoPath("daily-videos/2026-12-27/vedic-maths.mp4"), true);
  assert.equal(isQueueVideoPath("daily-videos/../secret.mp4"), false);
  assert.equal(isQueueVideoPath("apps/web/x.mp4"), false);
});
