import { regionalPrePublishCheck } from "./regionalCheck";
import { regionalSlugFor } from "./languages";
import type { SainikQueueItem } from "./types";
import type { RegionalQueueItem } from "./regionalTypes";

/**
 * Regional-language half of the Sainik School 2027 autopilot. A regional
 * version goes live only once its English original is PUBLISHED (so it
 * follows the same 5-a-day English schedule), and only if it passes
 * regionalPrePublishCheck; a failing one is held and reported. Like the
 * English publisher it only ever creates rows: any existing row for that
 * slug, in any state, is left alone, so a person can hold a post by setting
 * it back to DRAFT in /admin.
 */
export interface RegionalPublisherDb {
  blogPost: {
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

export interface RegionalRunResult {
  published: { slug: string; lang: string; title: string }[];
  held: { slug: string; lang: string; reason: string }[];
  waitingForEnglish: number;
}

export async function publishRegionalBatch(
  db: RegionalPublisherDb,
  regionalQueue: RegionalQueueItem[],
  englishQueue: SainikQueueItem[],
  now: Date = new Date()
): Promise<RegionalRunResult> {
  const englishBySlug = new Map(englishQueue.map((item) => [item.slug, item]));
  const englishSlugs = Array.from(new Set(regionalQueue.map((item) => item.slug)));
  const regionalSlugs = regionalQueue.map((item) => regionalSlugFor(item.slug, item.lang));
  const existing = await db.blogPost.findMany({
    where: { slug: { in: [...englishSlugs, ...regionalSlugs] } },
    select: { slug: true, status: true },
  });
  const statusBySlug = new Map(existing.map((row) => [row.slug, row.status]));

  const result: RegionalRunResult = { published: [], held: [], waitingForEnglish: 0 };
  const ordered = [...regionalQueue].sort((a, b) => a.order - b.order || a.lang.localeCompare(b.lang));

  for (const item of ordered) {
    const slug = regionalSlugFor(item.slug, item.lang);
    if (statusBySlug.has(slug)) continue;
    if (statusBySlug.get(item.slug) !== "PUBLISHED") {
      result.waitingForEnglish += 1;
      continue;
    }
    const english = englishBySlug.get(item.slug);
    if (!english) {
      result.held.push({ slug: item.slug, lang: item.lang, reason: "no English original in the queue" });
      continue;
    }
    const check = regionalPrePublishCheck(item, item.lang, english.en.content);
    if (!check.ok) {
      result.held.push({ slug: item.slug, lang: item.lang, reason: `failed the pre-publish check: ${check.problems.join("; ")}` });
      continue;
    }
    await db.blogPost.create({
      data: {
        title: item.title,
        slug,
        category: item.category,
        excerpt: item.excerpt,
        content: item.content,
        status: "PUBLISHED",
        publishedAt: now,
      },
    });
    result.published.push({ slug: item.slug, lang: item.lang, title: item.title });
  }
  return result;
}
