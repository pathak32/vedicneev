/**
 * Shared facts for the Sainik School 2027 blog series and its daily autopilot.
 * Kept free of imports so the pre-publish check can be unit tested on its own.
 */

export const SAINIK_BLOG_CATEGORY_EN = "Sainik School 2027: New Year Series";
export const SAINIK_BLOG_CATEGORY_HI = "सैनिक स्कूल 2027: नए साल की सीरीज़";

/** A Hindi blog row's slug ends with this; the page lives at /hi/blog/<slug without it>. */
export const HINDI_SLUG_SUFFIX = "-hi";

/** English + Hindi pairs published per India day. */
export const SAINIK_POSTS_PER_DAY = 5;

/** Nothing is published before this hour, India time, so posts land in the morning. */
export const SAINIK_PUBLISH_FROM_IST_HOUR = 7;

export function isHindiSlug(slug: string): boolean {
  return slug.endsWith(HINDI_SLUG_SUFFIX);
}

export function hindiSlugFor(englishSlug: string): string {
  return `${englishSlug}${HINDI_SLUG_SUFFIX}`;
}

export function englishSlugFor(hindiSlug: string): string {
  return hindiSlug.slice(0, -HINDI_SLUG_SUFFIX.length);
}
