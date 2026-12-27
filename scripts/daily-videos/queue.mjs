// Pure queue logic for the daily video poster, kept separate from git and
// network calls so it can be tested with `node --test`.

export const PLATFORMS = ["linkedin"]; // youtube, instagram, facebook come after the LinkedIn sample.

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
    if (Number.isNaN(Date.parse(entry.postAfter)) || Date.parse(entry.postAfter) > now.getTime()) continue;
    return entry;
  }
  return null;
}

// In the LinkedIn video viewer only about the first 40 characters of the
// caption show before "...", so the first line must carry the hook and the
// link. See daily-videos/README.md for the caption format.
export const LINKEDIN_FIRST_LINE_MAX = 45;
export const LINKEDIN_COMMENT_MAX = 1250; // LinkedIn's limit for comment text.
const SITE = "vedicmindai.in";

/** Why a LinkedIn caption or first comment can't be posted, or null if both are fine. */
export function linkedinProblem(entry) {
  const caption = entry.captions?.linkedin ?? "";
  const firstLine = caption.split("\n")[0].trim();
  const length = [...firstLine].length;
  if (!firstLine.includes(SITE)) return `the caption's first line must include ${SITE}`;
  if (length > LINKEDIN_FIRST_LINE_MAX) return `the caption's first line is ${length} characters; keep it to ${LINKEDIN_FIRST_LINE_MAX}`;
  const comment = entry.firstComment?.linkedin;
  if (typeof comment !== "string" || !comment.includes(`https://${SITE}`)) return `firstComment.linkedin must include https://${SITE}`;
  if ([...comment].length > LINKEDIN_COMMENT_MAX) return `firstComment.linkedin is longer than ${LINKEDIN_COMMENT_MAX} characters`;
  return null;
}
