/**
 * Input checks for /api/cron/publish-daily-video. Kept outside the route file
 * because Next.js route modules may only export handlers and route config.
 */

/** An .mp4 committed under daily-videos/, with no way to step outside it. */
export function isValidVideoPath(path: unknown): path is string {
  return typeof path === "string" && /^daily-videos\/[A-Za-z0-9_\-/]+\.mp4$/.test(path) && !path.includes("..");
}

/** A .jpg committed under daily-videos/ (a blog photo post's card), with no way to step outside it. */
export function isValidImagePath(path: unknown): path is string {
  return typeof path === "string" && /^daily-videos\/[A-Za-z0-9_\-/]+\.jpe?g$/.test(path) && !path.includes("..");
}

/** A full 40-character commit SHA, so the exact committed file is posted. */
export function isValidCommit(ref: unknown): ref is string {
  return typeof ref === "string" && /^[0-9a-f]{40}$/.test(ref);
}
