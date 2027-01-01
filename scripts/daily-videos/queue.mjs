// Pure queue logic for the daily video poster, kept separate from git and
// network calls so it can be tested with `node --test`.

// "unlisted" is for a first test: only people with the link can see it.
export const YOUTUBE_PRIVACY = ["public", "unlisted", "private"];
export const PLATFORMS = ["linkedin", "youtube", "instagram", "facebook"];

/**
 * The next entry to post on a platform: approved by Hitesh, due, and never
 * attempted on that platform before. Any earlier attempt, even a failed one,
 * blocks a retry, because a failure after LinkedIn accepted the post would
 * otherwise post the same video twice. A person clears a failed attempt by hand.
 */
export function nextDue(queue, platform, now = new Date()) {
  for (const entry of queue.entries ?? []) {
    if (entry.approved !== true) continue;
    if (entry.posted?.[platform]) continue;
    if (!entry.captions?.[platform]) continue;
    const due = Date.parse(dueAt(entry, platform) ?? "");
    if (Number.isNaN(due) || due > now.getTime()) continue;
    return entry;
  }
  return null;
}

/**
 * When an entry may post on a platform. postAfter is either one time for every
 * platform, or one time per platform (the rotation, see rotation.mjs). A
 * platform missing from a per-platform postAfter never posts that entry.
 */
export function dueAt(entry, platform) {
  const { postAfter } = entry;
  if (postAfter && typeof postAfter === "object") return postAfter[platform];
  return postAfter;
}

// In the LinkedIn video viewer only about the first 40 characters of the
// caption show before "...", so the first line must carry the hook and the
// link. See daily-videos/README.md for the caption format.
export const LINKEDIN_FIRST_LINE_MAX = 45;
export const LINKEDIN_COMMENT_MAX = 1250; // LinkedIn's limit for comment text.
const SITE = "vedicmindai.in";

// A blog photo post links one Vedic Neev blog page, so its LinkedIn first line
// carries that full https link (the feed shows about 140 characters).
export const PHOTO_FIRST_LINE_MAX = 160;
const PHOTO_LINK_SITES = ["https://www.vedicneev.com/", "https://vedicmindai.in"];

/** Why a LinkedIn caption or first comment can't be posted, or null if both are fine. */
export function linkedinProblem(entry) {
  const caption = entry.captions?.linkedin ?? "";
  if (entry.type === "photo") {
    const firstLine = caption.split("\n")[0].trim();
    const length = [...firstLine].length;
    if (!PHOTO_LINK_SITES.some((site) => firstLine.includes(site))) return "the caption's first line must include the blog's https link";
    if (length > PHOTO_FIRST_LINE_MAX) return `the caption's first line is ${length} characters; keep it to ${PHOTO_FIRST_LINE_MAX}`;
    const comment = entry.firstComment?.linkedin;
    if (comment !== undefined && (typeof comment !== "string" || comment.trim() === "" || [...comment].length > LINKEDIN_COMMENT_MAX)) return `firstComment.linkedin must be 1 to ${LINKEDIN_COMMENT_MAX} characters`;
    return null;
  }
  const firstLine = caption.split("\n")[0].trim();
  const length = [...firstLine].length;
  if (!firstLine.includes(SITE)) return `the caption's first line must include ${SITE}`;
  if (length > LINKEDIN_FIRST_LINE_MAX) return `the caption's first line is ${length} characters; keep it to ${LINKEDIN_FIRST_LINE_MAX}`;
  const comment = entry.firstComment?.linkedin;
  if (typeof comment !== "string" || !comment.includes(`https://${SITE}`)) return `firstComment.linkedin must include https://${SITE}`;
  if ([...comment].length > LINKEDIN_COMMENT_MAX) return `firstComment.linkedin is longer than ${LINKEDIN_COMMENT_MAX} characters`;
  return null;
}

// Limits from each platform's API docs. Instagram and Facebook Reel captions
// don't make links clickable, so those captions point to the profile link.
const YOUTUBE_TITLE_MAX = 100;
const YOUTUBE_DESCRIPTION_MAX = 5000;
const INSTAGRAM_CAPTION_MAX = 2200;
const INSTAGRAM_HASHTAG_MAX = 30;
const FACEBOOK_CAPTION_MAX = 5000;

/** Why an entry's caption for a platform can't be posted, or null if it is fine. */
export function captionProblem(entry, platform) {
  const caption = entry.captions?.[platform];
  if (platform === "linkedin") return linkedinProblem(entry);
  if (platform === "youtube") {
    if (typeof caption !== "object" || caption === null) return "captions.youtube must be { title, description, madeForKids }";
    const { title, description, madeForKids } = caption;
    if (typeof title !== "string" || title.trim() === "" || [...title].length > YOUTUBE_TITLE_MAX) return `the YouTube title must be 1 to ${YOUTUBE_TITLE_MAX} characters`;
    if (/[<>]/.test(title) || /[<>]/.test(description ?? "")) return "YouTube does not accept < or > in the title or description";
    if (typeof description !== "string" || !description.includes(`https://${SITE}`)) return `the YouTube description must include https://${SITE}`;
    if ([...description].length > YOUTUBE_DESCRIPTION_MAX) return `the YouTube description is longer than ${YOUTUBE_DESCRIPTION_MAX} characters`;
    if (typeof madeForKids !== "boolean") return "captions.youtube.madeForKids must be true or false (Hitesh decides)";
    if (caption.privacy !== undefined && !YOUTUBE_PRIVACY.includes(caption.privacy)) return `captions.youtube.privacy must be one of ${YOUTUBE_PRIVACY.join(", ")}`;
    return null;
  }
  if (typeof caption !== "string" || caption.trim() === "") return `captions.${platform} must be text`;
  if (platform === "instagram") {
    if ([...caption].length > INSTAGRAM_CAPTION_MAX) return `the Instagram caption is longer than ${INSTAGRAM_CAPTION_MAX} characters`;
    if ((caption.match(/#[^\s#]+/g) ?? []).length > INSTAGRAM_HASHTAG_MAX) return `Instagram allows at most ${INSTAGRAM_HASHTAG_MAX} hashtags`;
  }
  if (platform === "facebook" && [...caption].length > FACEBOOK_CAPTION_MAX) return `the Facebook caption is longer than ${FACEBOOK_CAPTION_MAX} characters`;
  return null;
}

/** An .mp4 committed under daily-videos/, with no way to step outside it. */
export function isQueueVideoPath(path) {
  return typeof path === "string" && /^daily-videos\/[A-Za-z0-9_\-/]+\.mp4$/.test(path) && !path.includes("..");
}

/** A .jpg cover committed under daily-videos/, with no way to step outside it. */
export function isQueueCoverPath(path) {
  return typeof path === "string" && /^daily-videos\/[A-Za-z0-9_\-/]+\.jpe?g$/.test(path) && !path.includes("..");
}

/** Why an entry's optional cover can't be used, or null if it is fine or absent. */
export function coverProblem(entry) {
  if (entry.cover === undefined) return null;
  return isQueueCoverPath(entry.cover) ? null : "cover must be a .jpg under daily-videos/";
}

// Besides videos, the queue can hold two other kinds of post (entry.type):
//   "carousel": 2 to 10 .jpg slides in `images`, posted to Instagram and Facebook.
//   "text": a text-only post, posted to Facebook and LinkedIn.
//   "photo": one .jpg in `image` (a blog tip card), posted to Instagram,
//     Facebook and LinkedIn. Its `checkLinks` (https addresses on the two
//     sites) must all open just before each post, or that post is held.
// An entry with no type is a video.
export const POST_TYPES = { video: PLATFORMS, carousel: ["instagram", "facebook"], text: ["facebook", "linkedin"], photo: ["instagram", "facebook", "linkedin"] };
export const CHECK_LINK_HOSTS = ["www.vedicneev.com", "vedicneev.com", "www.vedicmindai.in", "vedicmindai.in"];

/** Why an entry's checkLinks can't be used, or null if they are fine or absent. */
export function checkLinksProblem(entry) {
  if (entry.checkLinks === undefined) return null;
  if (!Array.isArray(entry.checkLinks) || entry.checkLinks.length > 5) return "checkLinks must list at most 5 links";
  for (const link of entry.checkLinks) {
    let url;
    try { url = new URL(link); } catch { return `checkLinks has a bad address: ${link}`; }
    if (url.protocol !== "https:" || !CHECK_LINK_HOSTS.includes(url.hostname)) return `checkLinks may only hold https links on vedicneev.com or vedicmindai.in: ${link}`;
  }
  return null;
}
export const CAROUSEL_MIN = 2;
export const CAROUSEL_MAX = 10; // Instagram's limit.

/** Why an entry can't be posted on a platform (its media or its caption), or null if it is fine. */
export function postProblem(entry, platform) {
  const type = entry.type ?? "video";
  const platforms = POST_TYPES[type];
  if (!platforms) return `type must be one of ${Object.keys(POST_TYPES).join(", ")}`;
  if (!platforms.includes(platform)) return `a ${type} post can't go to ${platform}`;
  if (type === "video") {
    if (!isQueueVideoPath(entry.video)) return "video must be an .mp4 under daily-videos/";
    return coverProblem(entry) ?? captionProblem(entry, platform);
  }
  if (type === "carousel") {
    const { images } = entry;
    if (!Array.isArray(images) || images.length < CAROUSEL_MIN || images.length > CAROUSEL_MAX) return `images must list ${CAROUSEL_MIN} to ${CAROUSEL_MAX} slides`;
    if (!images.every(isQueueCoverPath)) return "every carousel slide must be a .jpg under daily-videos/";
  }
  if (type === "photo") {
    if (!isQueueCoverPath(entry.image)) return "image must be a .jpg under daily-videos/";
    const problem = checkLinksProblem(entry);
    if (problem) return problem;
    if (entry.linkedinAs !== undefined && entry.linkedinAs !== "text") return 'linkedinAs may only be "text"';
  }
  return captionProblem(entry, platform);
}
