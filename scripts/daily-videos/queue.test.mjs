import assert from "node:assert/strict";
import { test } from "node:test";

import { linkedinProblem, nextDue } from "./queue.mjs";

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
