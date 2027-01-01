import { prePublishCheck } from "./check";
import { SAINIK_BLOG_CATEGORY_EN, SAINIK_BLOG_CATEGORY_HI, hindiSlugFor } from "./constants";
import type { SainikQueueItem } from "./types";

/**
 * One-time refresh of Sainik School 2027 posts that are already live, for
 * when the owner says yes to changing them (31 Dec 2026: "Yes, update the
 * five live blogs", to add the parents' search words and FAQ).
 *
 * The autopilot only ever creates posts. This updates the title, excerpt and
 * body of a live post to its current queue version, and only when:
 * - its slug is listed in SAINIK_LIVE_REFRESH,
 * - the row is PUBLISHED (a row a person set back to DRAFT is left alone),
 * - the row still holds exactly the version that first went live (its
 *   fingerprint is the one listed), so a later hand edit is never undone,
 * - the new version passes prePublishCheck.
 * publishedAt is kept, so the post keeps its place and date on the blog.
 * Once a row holds the new version there is nothing left to do, so calling
 * this every hour is harmless.
 */

/** A short fingerprint of a post version (FNV-1a over title, excerpt and body, plus length). */
export function postFingerprint(post: { title: string; excerpt: string; content: string }): string {
  const text = `${post.title}\n${post.excerpt}\n${post.content}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${hash.toString(16).padStart(8, "0")}-${text.length}`;
}

/** Live slug -> fingerprint of the version first published (posts 1-5 went live on 31 Dec 2026, posts 6-10 on 1 Jan 2027, from the queue live then). */
export const SAINIK_LIVE_REFRESH: Record<string, string> = {
  "aissee-2027-class-6-30-day-new-year-plan": "cad75912-6348",
  "aissee-2027-class-6-30-day-new-year-plan-hi": "5d41078c-6529",
  "aissee-2027-class-9-30-day-new-year-plan": "9daf4d9f-6653",
  "aissee-2027-class-9-30-day-new-year-plan-hi": "419d6777-6720",
  "aissee-2027-class-6-paper-on-one-page": "5d2d7000-6496",
  "aissee-2027-class-6-paper-on-one-page-hi": "41ed40c7-6678",
  "aissee-2027-class-9-paper-on-one-page": "17d9271a-6167",
  "aissee-2027-class-9-paper-on-one-page-hi": "0b081230-6375",
  "aissee-25-percent-rule-section-pass-mark": "0e3d4eea-6546",
  "aissee-25-percent-rule-section-pass-mark-hi": "c359e7cc-6779",
  "aissee-no-negative-marking-no-empty-bubble": "c52268b9-5721",
  "aissee-no-negative-marking-no-empty-bubble-hi": "e59ac7e1-5733",
  "aissee-class-6-72-seconds-time-planning": "320dfdd9-6186",
  "aissee-class-6-72-seconds-time-planning-hi": "09cda040-6325",
  "aissee-class-9-180-minutes-five-sections-plan": "a3862d02-6158",
  "aissee-class-9-180-minutes-five-sections-plan-hi": "0d71c3ac-6163",
  "aissee-2027-last-7-days-revision-plan": "b2276cbf-6366",
  "aissee-2027-last-7-days-revision-plan-hi": "1f961f5f-6642",
  "aissee-2027-admit-card-city-slip-checklist": "b84bf3c0-6366",
  "aissee-2027-admit-card-city-slip-checklist-hi": "dea34b3a-6311",
};

export interface RefreshDb {
  blogPost: {
    findMany(args: {
      where: { slug: { in: string[] } };
      select: { slug: true; status: true; title: true; excerpt: true; content: true };
    }): Promise<{ slug: string; status: "DRAFT" | "PUBLISHED"; title: string; excerpt: string; content: string }[]>;
    update(args: { where: { slug: string }; data: { title: string; excerpt: string; content: string } }): Promise<unknown>;
  };
}

export interface RefreshResult {
  updated: string[];
  skipped: { slug: string; reason: string }[];
}

export async function refreshSainikLivePosts(
  db: RefreshDb,
  queue: SainikQueueItem[],
  list: Record<string, string> = SAINIK_LIVE_REFRESH
): Promise<RefreshResult> {
  const result: RefreshResult = { updated: [], skipped: [] };
  const versions = queue.flatMap((item) => [
    { ...item.en, slug: item.slug, category: SAINIK_BLOG_CATEGORY_EN, lang: "en" as const },
    { ...item.hi, slug: hindiSlugFor(item.slug), category: SAINIK_BLOG_CATEGORY_HI, lang: "hi" as const },
  ]).filter((v) => v.slug in list);
  if (versions.length === 0) return result;

  const rows = await db.blogPost.findMany({
    where: { slug: { in: versions.map((v) => v.slug) } },
    select: { slug: true, status: true, title: true, excerpt: true, content: true },
  });
  const rowBySlug = new Map(rows.map((row) => [row.slug, row]));

  for (const version of versions) {
    const row = rowBySlug.get(version.slug);
    if (!row) continue; // not live yet: the autopilot publishes the new version itself
    const live = postFingerprint(row);
    if (live === postFingerprint(version)) continue; // already updated
    if (row.status !== "PUBLISHED") {
      result.skipped.push({ slug: version.slug, reason: "a person holds this post (not published)" });
      continue;
    }
    if (live !== list[version.slug]) {
      result.skipped.push({ slug: version.slug, reason: "changed since it first went live, so left as it is" });
      continue;
    }
    const check = prePublishCheck(version, version.lang);
    if (!check.ok) {
      result.skipped.push({ slug: version.slug, reason: `new version failed the pre-publish check: ${check.problems.join("; ")}` });
      continue;
    }
    await db.blogPost.update({
      where: { slug: version.slug },
      data: { title: version.title, excerpt: version.excerpt, content: version.content },
    });
    result.updated.push(version.slug);
  }
  return result;
}
