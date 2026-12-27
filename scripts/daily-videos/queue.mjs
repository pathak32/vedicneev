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
