import type { MetadataRoute } from "next";

import { getAllPublishedRegionalPosts, getPublishedHindiPosts, getPublishedPosts } from "@/lib/blog/queries";
import { englishSlugFor } from "@/lib/blog/sainik/constants";
import { articleLanguages } from "@/lib/blog/sainik/hreflang";
import { REGIONAL_LANG_CODES, parseRegionalSlug, type RegionalLang } from "@/lib/blog/sainik/languages";
import { BOARD_DATA, type BoardType } from "@/lib/marketing/examBoards";
import { PYQ_CLASS9_EXAMS, PYQ_CLASS9_YEARS } from "@/lib/exam/pyqClass9";
import { SITE_URL } from "@/lib/siteConfig";

/**
 * The static public pages (English + their /hi/* twins — faq/privacy/
 * terms/disclaimer, plus /hi/blog and each published Hindi post, and each published regional-language post under /<code>/blog), the exam-board / PYQ landing pages, and every PUBLISHED blog
 * post. Everything else (dashboard, parent, onboarding, /exam/live/*,
 * /practice/*, results, OMR tools, /admin) is account-, session-, or
 * admin-specific and marked `robots: { index: false }` in its own layout —
 * deliberately kept out of the sitemap too, so Search Console's
 * "Discovered" queue isn't padded with URLs that were never meant to rank
 * (submitting a noindex URL here doesn't itself hurt indexing, but it
 * contradicts those layouts' whole reason for existing, so this list is
 * kept in sync with them rather than the inverse).
 */
// Revalidate periodically (like the blog pages) so newly published posts
// show up here without needing a full redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const [posts, hindiPosts, regionalPosts] = await Promise.all([
    getPublishedPosts(),
    getPublishedHindiPosts(),
    getAllPublishedRegionalPosts(),
  ]);
  const hindiTwins = new Set(hindiPosts.map((p) => englishSlugFor(p.slug)));
  const englishSlugs = new Set(posts.map((p) => p.slug));
  const regionalBySlug = new Map<string, RegionalLang[]>();
  for (const row of regionalPosts) {
    const parsed = parseRegionalSlug(row.slug);
    if (!parsed) continue;
    regionalBySlug.set(parsed.englishSlug, [...(regionalBySlug.get(parsed.englishSlug) ?? []), parsed.code]);
  }
  const versionsOf = (slug: string) => ({
    english: englishSlugs.has(slug),
    hindi: hindiTwins.has(slug),
    regional: REGIONAL_LANG_CODES.filter((code) => regionalBySlug.get(slug)?.includes(code)),
  });
  const hasTranslation = (slug: string) => hindiTwins.has(slug) || regionalBySlug.has(slug);
  const regionalIndexes = REGIONAL_LANG_CODES.filter((code) => regionalPosts.some((row) => row.slug.endsWith(`-lang-${code}`)));

  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/sainik-school-2027`, lastModified, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/store`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/sprints`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/learn`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/blog`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/hi/blog`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/exam-strategy`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/podcasts`, lastModified, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/pyq/class-9`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/faq`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/hi/faq`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/privacy`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/hi/privacy`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/hi/terms`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/disclaimer`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/hi/disclaimer`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/refund-policy`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    ...(Object.keys(BOARD_DATA) as BoardType[]).map((board) => ({
      url: `${SITE_URL}/exam-boards/${board}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...PYQ_CLASS9_EXAMS.flatMap((exam) =>
      PYQ_CLASS9_YEARS.map((year) => ({
        url: `${SITE_URL}/pyq/class-9/${exam.key}/${year}`,
        lastModified,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      }))
    ),
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      ...(hasTranslation(post.slug) ? { alternates: { languages: articleLanguages(post.slug, versionsOf(post.slug), SITE_URL) } } : {}),
    })),
    ...hindiPosts.map((post) => {
      const slug = englishSlugFor(post.slug);
      return {
        url: `${SITE_URL}/hi/blog/${slug}`,
        lastModified: post.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
        alternates: { languages: articleLanguages(slug, versionsOf(slug), SITE_URL) },
      };
    }),
    // A language's index is listed once it has a published post.
    ...regionalIndexes.map((code) => ({
      url: `${SITE_URL}/${code}/blog`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...regionalPosts.flatMap((row) => {
      const parsed = parseRegionalSlug(row.slug);
      if (!parsed) return [];
      return [
        {
          url: `${SITE_URL}/${parsed.code}/blog/${parsed.englishSlug}`,
          lastModified: row.updatedAt,
          changeFrequency: "monthly" as const,
          priority: 0.5,
          alternates: { languages: articleLanguages(parsed.englishSlug, versionsOf(parsed.englishSlug), SITE_URL) },
        },
      ];
    }),
  ];
}
