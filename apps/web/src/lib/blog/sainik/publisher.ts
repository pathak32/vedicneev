import { prePublishCheck } from "./check";
import {
  SAINIK_BLOG_CATEGORY_EN,
  SAINIK_BLOG_CATEGORY_HI,
  SAINIK_POSTS_PER_DAY,
  SAINIK_PUBLISH_FROM_IST_HOUR,
  hindiSlugFor,
} from "./constants";
import type { SainikQueueItem } from "./types";

/**
 * The Sainik School 2027 blog autopilot: each India day, from 7 AM, publish
 * the next SAINIK_POSTS_PER_DAY English posts from the queue, each with its
 * Hindi twin. Called by /api/cron/publish-sainik-blogs, which GitHub Actions
 * hits every hour, so it must be safe to call many times a day: it counts
 * what already went out today and only tops up to the daily number.
 *
 * Rules:
 * - Every post runs prePublishCheck first. If the English or the Hindi
 *   version fails, the pair is held (nothing is written) and reported.
 * - A queued slug that already has a row in any state other than PUBLISHED
 *   (for example an admin set it back to DRAFT) is treated as held by a
 *   person and skipped, so the autopilot never undoes a manual unpublish.
 * - The queue is only ever created from, never edited: a published post is
 *   left exactly as it is.
 * - A post with publishFrom waits until that India day; later posts in the
 *   queue go out meanwhile.
 */

/** The small part of the Prisma client this needs, so tests can pass a fake. */
export interface PublisherDb {
  blogPost: {
    count(args: { where: { category: string; status: "PUBLISHED"; publishedAt: { gte: Date } } }): Promise<number>;
    findMany(args: {
      where: { slug: { in: string[] } };
      select: { slug: true; status: true };
    }): Promise<{ slug: string; status: "DRAFT" | "PUBLISHED" }[]>;
    create(args: {
      data: {
        title: string;
        slug: string;
        category: string;
        excerpt: string;
        content: string;
        status: "PUBLISHED";
        publishedAt: Date;
      };
    }): Promise<unknown>;
  };
}

export interface PublishedPair {
  order: number;
  slug: string;
  title: string;
}

export interface HeldPost {
  order: number;
  slug: string;
  reason: string;
}

export interface PublishRunResult {
  /** Why nothing was attempted, when nothing was. */
  skipped?: "before-publish-hour" | "daily-quota-met" | "queue-finished" | "nothing-due-yet";
  publishedToday: number;
  published: PublishedPair[];
  held: HeldPost[];
  remainingInQueue: number;
}

const IST_OFFSET_MS = 330 * 60 * 1000;

/** Midnight India time, for the India day that `now` falls in, as a UTC Date. */
export function startOfIndiaDay(now: Date): Date {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const midnightIstAsUtc = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  return new Date(midnightIstAsUtc - IST_OFFSET_MS);
}

/** The India calendar day of `now`, as YYYY-MM-DD. */
export function indiaDate(now: Date): string {
  return new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function indiaHour(now: Date): number {
  return new Date(now.getTime() + IST_OFFSET_MS).getUTCHours();
}

export async function publishSainikBatch(
  db: PublisherDb,
  queue: SainikQueueItem[],
  now: Date = new Date(),
  perDay: number = SAINIK_POSTS_PER_DAY
): Promise<PublishRunResult> {
  const ordered = [...queue].sort((a, b) => a.order - b.order);
  const allSlugs = ordered.flatMap((item) => [item.slug, hindiSlugFor(item.slug)]);
  const existing = await db.blogPost.findMany({ where: { slug: { in: allSlugs } }, select: { slug: true, status: true } });
  const statusBySlug = new Map(existing.map((row) => [row.slug, row.status]));

  const publishedToday = await db.blogPost.count({
    where: { category: SAINIK_BLOG_CATEGORY_EN, status: "PUBLISHED", publishedAt: { gte: startOfIndiaDay(now) } },
  });

  const waiting = ordered.filter((item) => !statusBySlug.has(item.slug) && !statusBySlug.has(hindiSlugFor(item.slug)));
  const held: HeldPost[] = ordered
    .filter((item) => statusBySlug.has(item.slug) || statusBySlug.has(hindiSlugFor(item.slug)))
    .filter((item) => statusBySlug.get(item.slug) !== "PUBLISHED" || statusBySlug.get(hindiSlugFor(item.slug)) !== "PUBLISHED")
    .map((item) => ({ order: item.order, slug: item.slug, reason: "a person holds this post (row exists but is not published)" }));

  const base = { publishedToday, published: [] as PublishedPair[], held };
  if (waiting.length === 0) return { ...base, skipped: "queue-finished", remainingInQueue: 0 };
  if (indiaHour(now) < SAINIK_PUBLISH_FROM_IST_HOUR) return { ...base, skipped: "before-publish-hour", remainingInQueue: waiting.length };
  if (publishedToday >= perDay) return { ...base, skipped: "daily-quota-met", remainingInQueue: waiting.length };
  const today = indiaDate(now);
  const due = waiting.filter((item) => !item.publishFrom || item.publishFrom <= today);
  if (due.length === 0) return { ...base, skipped: "nothing-due-yet", remainingInQueue: waiting.length };

  let room = perDay - publishedToday;
  const published: PublishedPair[] = [];
  let remaining = waiting.length;

  for (const item of due) {
    if (room <= 0) break;
    const en = { ...item.en, slug: item.slug, category: SAINIK_BLOG_CATEGORY_EN };
    const hi = { ...item.hi, slug: hindiSlugFor(item.slug), category: SAINIK_BLOG_CATEGORY_HI };
    const enCheck = prePublishCheck(en, "en");
    const hiCheck = prePublishCheck(hi, "hi");
    if (!enCheck.ok || !hiCheck.ok) {
      const reasons = [...enCheck.problems.map((p) => `English: ${p}`), ...hiCheck.problems.map((p) => `Hindi: ${p}`)];
      held.push({ order: item.order, slug: item.slug, reason: `failed the pre-publish check: ${reasons.join("; ")}` });
      remaining -= 1;
      continue;
    }

    // English first, so a failure part-way leaves at worst an English post
    // without its twin (the page then shows no Hindi link), never a Hindi
    // page whose English original is missing. The next run fills the gap:
    // that item is skipped by `waiting`, and shows up under `held` so a
    // person sees it.
    await db.blogPost.create({ data: { ...en, status: "PUBLISHED", publishedAt: now } });
    await db.blogPost.create({ data: { ...hi, status: "PUBLISHED", publishedAt: now } });
    published.push({ order: item.order, slug: item.slug, title: item.en.title });
    room -= 1;
    remaining -= 1;
  }

  return { publishedToday: publishedToday + published.length, published, held, remainingInQueue: remaining };
}
