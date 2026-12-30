import assert from "node:assert/strict";
import { test } from "node:test";

import { captionProblem, checkLinksProblem, coverProblem, isQueueVideoPath, linkedinProblem, nextDue, postProblem } from "./queue.mjs";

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

test("a per-platform postAfter makes each platform wait for its own time", async () => {
  const entry = { ...base, id: "r", approved: true, captions: { facebook: "a", instagram: "b" }, postAfter: { facebook: "2026-12-27T03:00:00Z", instagram: "2026-12-27T14:00:00Z" } };
  assert.equal(nextDue({ entries: [entry] }, "facebook", now).id, "r");
  assert.equal(nextDue({ entries: [entry] }, "instagram", now), null);
});

test("the rotation moves each video Facebook, then Instagram, then YouTube", async () => {
  const { rotationTimes, nextFirstSlot } = await import("./rotation.mjs");
  // 10:00 AM IST on Dec 28 -> first slot 12:30 PM IST (07:00 UTC).
  const first = nextFirstSlot({ entries: [] }, new Date("2026-12-28T04:30:00Z"));
  assert.equal(first.toISOString(), "2026-12-28T07:00:00.000Z");
  assert.deepEqual(rotationTimes(first), {
    facebook: "2026-12-28T07:00:00.000Z",
    instagram: "2026-12-28T14:00:00.000Z",
    youtube: "2026-12-29T07:00:00.000Z",
    linkedin: "2026-12-28T07:00:00.000Z",
  });
  // The next video takes the evening Facebook slot and skips LinkedIn.
  const second = nextFirstSlot({ entries: [{ postAfter: rotationTimes(first) }] }, new Date("2026-12-28T04:30:00Z"));
  assert.deepEqual(rotationTimes(second), {
    facebook: "2026-12-28T14:00:00.000Z",
    instagram: "2026-12-29T07:00:00.000Z",
    youtube: "2026-12-29T14:00:00.000Z",
  });
});

test("accepts a .jpg cover under daily-videos/ and nothing else", () => {
  assert.equal(coverProblem({}), null);
  assert.equal(coverProblem({ cover: "daily-videos/2026-12-28/w03-97x96-cover.jpg" }), null);
  assert.match(coverProblem({ cover: "daily-videos/../secrets.jpg" }), /cover/);
  assert.match(coverProblem({ cover: "daily-videos/x.png" }), /cover/);
  assert.match(coverProblem({ cover: "https://example.com/x.jpg" }), /cover/);
});

const slides = ["daily-videos/d/slide_01.jpg", "daily-videos/d/slide_02.jpg"];

test("a carousel goes only to Instagram and Facebook, with 2 to 10 .jpg slides", () => {
  const carousel = { type: "carousel", images: slides, captions: { instagram: "hi", facebook: "hi", linkedin: "hi" } };
  assert.equal(postProblem(carousel, "instagram"), null);
  assert.equal(postProblem(carousel, "facebook"), null);
  assert.match(postProblem(carousel, "linkedin"), /can't go to linkedin/);
  assert.match(postProblem({ ...carousel, images: [slides[0]] }, "instagram"), /2 to 10/);
  assert.match(postProblem({ ...carousel, images: [slides[0], "daily-videos/d/x.png"] }, "instagram"), /\.jpg/);
  assert.match(postProblem({ ...carousel, images: [slides[0], "../secrets.jpg"] }, "facebook"), /\.jpg/);
});

test("a text post goes only to Facebook and LinkedIn, with LinkedIn's link rules", () => {
  const text = { type: "text", captions: { facebook: "hi", ...good.captions }, firstComment: good.firstComment };
  assert.equal(postProblem(text, "facebook"), null);
  assert.equal(postProblem(text, "linkedin"), null);
  assert.match(postProblem(text, "instagram"), /can't go to instagram/);
  assert.match(postProblem({ ...text, firstComment: {} }, "linkedin"), /firstComment/);
});

test("a video entry keeps the old checks, and an unknown type is refused", () => {
  assert.match(postProblem({ video: "x.mp4", captions: { facebook: "hi" } }, "facebook"), /\.mp4/);
  assert.equal(postProblem({ video: "daily-videos/x.mp4", captions: { facebook: "hi" } }, "facebook"), null);
  assert.match(postProblem({ type: "story", captions: { facebook: "hi" } }, "facebook"), /type must be/);
});

const photo = (over = {}) => ({
  id: "p",
  type: "photo",
  approved: true,
  postAfter: "2027-01-01T03:00:00Z",
  image: "daily-videos/2027-01-01/blog-tip-001-hi.jpg",
  checkLinks: ["https://www.vedicneev.com/hi/blog/x-hi", "https://www.vedicneev.com/go/sainik-99"],
  captions: {
    instagram: "आधा पेपर Maths का है",
    facebook: "आधा पेपर Maths का है https://www.vedicneev.com/hi/blog/x-hi",
    linkedin: "सैनिक स्कूल 2027: आधा पेपर Maths का है · https://www.vedicneev.com/hi/blog/x-hi\nmore",
  },
  firstComment: { linkedin: "₹99 Mock Pack: https://www.vedicneev.com/go/sainik-99" },
  ...over,
});

test("a photo post goes to Instagram, Facebook and LinkedIn, not YouTube", () => {
  for (const platform of ["instagram", "facebook", "linkedin"]) assert.equal(postProblem(photo(), platform), null);
  assert.match(postProblem(photo(), "youtube"), /can't go to youtube/);
});

test("a photo post needs one .jpg under daily-videos/", () => {
  assert.match(postProblem(photo({ image: "apps/x.jpg" }), "facebook"), /image must be/);
  assert.match(postProblem(photo({ image: undefined }), "facebook"), /image must be/);
});

test("checkLinks only takes https links on the two sites", () => {
  assert.equal(checkLinksProblem(photo()), null);
  assert.match(checkLinksProblem(photo({ checkLinks: ["http://www.vedicneev.com/a"] })), /https/);
  assert.match(checkLinksProblem(photo({ checkLinks: ["https://evil.example/a"] })), /vedicneev/);
  assert.match(checkLinksProblem(photo({ checkLinks: "https://www.vedicneev.com/" })), /at most 5/);
});

test("a photo post's LinkedIn first line carries the blog link", () => {
  assert.equal(linkedinProblem(photo()), null);
  assert.match(linkedinProblem(photo({ captions: { linkedin: "no link here\nhttps://www.vedicneev.com/a" } })), /first line/);
  assert.match(linkedinProblem(photo({ captions: { linkedin: "x".repeat(170) + " https://www.vedicneev.com/a" } })), /keep it to/);
});
