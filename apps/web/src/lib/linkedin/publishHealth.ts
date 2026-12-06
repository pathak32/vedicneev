/**
 * Pure checks behind the warning banner on /admin/content: is the LinkedIn
 * token close to its end date, and are scheduled posts sitting past their
 * time? Overdue posts are the symptom of an expired token (or a stalled
 * scheduler), so the banner works even when LINKEDIN_TOKEN_EXPIRES_AT is unset.
 */
const OVERDUE_GRACE_MS = 90 * 60 * 1000;
const WARN_DAYS = 7;

export interface PublishHealth {
  overdueCount: number;
  /** Whole days until the token's end date; null when LINKEDIN_TOKEN_EXPIRES_AT is unset or invalid. Negative once past. */
  tokenDaysLeft: number | null;
}

export function assessPublishHealth(input: {
  scheduledTimes: Date[];
  tokenExpiresAt: string | undefined;
  now?: Date;
}): PublishHealth {
  const now = input.now ?? new Date();
  const overdueCount = input.scheduledTimes.filter((t) => now.getTime() - t.getTime() > OVERDUE_GRACE_MS).length;

  let tokenDaysLeft: number | null = null;
  if (input.tokenExpiresAt && /^\d{4}-\d{2}-\d{2}$/.test(input.tokenExpiresAt)) {
    // End of the stated day in IST, so "2027-02-04" means usable through that day.
    const end = new Date(`${input.tokenExpiresAt}T23:59:59+05:30`);
    tokenDaysLeft = Math.floor((end.getTime() - now.getTime()) / 86_400_000);
  }
  return { overdueCount, tokenDaysLeft };
}

export function healthWarning(health: PublishHealth): { title: string; detail: string } | null {
  const { overdueCount, tokenDaysLeft } = health;
  if (tokenDaysLeft !== null && tokenDaysLeft < 0) {
    return {
      title: "LinkedIn token has expired",
      detail: "Posts will fail until a new token is generated. Create one in the LinkedIn Developer Portal (Tools, OAuth token generator), update LINKEDIN_ACCESS_TOKEN and LINKEDIN_TOKEN_EXPIRES_AT in Vercel, then redeploy.",
    };
  }
  if (overdueCount > 0) {
    return {
      title: `${overdueCount} scheduled post${overdueCount === 1 ? " is" : "s are"} overdue`,
      detail: "Posts more than 90 minutes late usually mean the LinkedIn token expired or the scheduler stopped. Check the latest run of the Publish scheduled LinkedIn posts workflow on GitHub.",
    };
  }
  if (tokenDaysLeft !== null && tokenDaysLeft <= WARN_DAYS) {
    return {
      title: `LinkedIn token expires in ${tokenDaysLeft} day${tokenDaysLeft === 1 ? "" : "s"}`,
      detail: "Generate a new token in the LinkedIn Developer Portal, update LINKEDIN_ACCESS_TOKEN and LINKEDIN_TOKEN_EXPIRES_AT in Vercel, then redeploy.",
    };
  }
  return null;
}
