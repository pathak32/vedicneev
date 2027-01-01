import { prisma } from "@vedicneev/db";

import { HINDI_SLUG_SUFFIX, hindiSlugFor } from "./sainik/constants";
import { REGIONAL_LANG_CODES, REGIONAL_SLUG_SUFFIXES, regionalSlugFor, type RegionalLang } from "./sainik/languages";

/**
 * Translations are ordinary BlogPost rows with a slug suffix, so no schema
 * change is needed (see src/lib/blog/sainik/constants.ts and languages.ts):
 * - Hindi: "<slug>-hi", served under /hi/blog/<slug>
 * - the other AISSEE languages: "<slug>-lang-<code>", served under /<code>/blog/<slug>
 * Both are kept out of the English /blog list and route.
 */
const notTranslated = {
  NOT: { OR: [{ slug: { endsWith: HINDI_SLUG_SUFFIX } }, ...REGIONAL_SLUG_SUFFIXES.map((suffix) => ({ slug: { endsWith: suffix } }))] },
};
const onlyHindi = { slug: { endsWith: HINDI_SLUG_SUFFIX } };

/** Published English posts, most recent first — used by the public /blog index and sitemap.ts. */
export function getPublishedPosts() {
  return prisma.blogPost.findMany({
    where: { status: "PUBLISHED", ...notTranslated },
    orderBy: { publishedAt: "desc" },
  });
}

/** A single published English post by slug, or null — the public /blog/[slug] route 404s when this is null. */
export function getPublishedPostBySlug(slug: string) {
  return prisma.blogPost.findFirst({ where: { slug, status: "PUBLISHED", ...notTranslated } });
}

/** Published Hindi posts, most recent first — /hi/blog index and sitemap.ts. */
export function getPublishedHindiPosts() {
  return prisma.blogPost.findMany({
    where: { status: "PUBLISHED", ...onlyHindi },
    orderBy: { publishedAt: "desc" },
  });
}

/** The published Hindi twin of an English slug (served at /hi/blog/<englishSlug>), or null. */
export function getPublishedHindiPostByEnglishSlug(englishSlug: string) {
  return prisma.blogPost.findFirst({ where: { slug: hindiSlugFor(englishSlug), status: "PUBLISHED" } });
}

/** True when the English original of a translation is published (for hreflang on translated pages). */
export async function hasPublishedEnglishPost(englishSlug: string) {
  const count = await prisma.blogPost.count({ where: { slug: englishSlug, status: "PUBLISHED" } });
  return count > 0;
}

/** Published posts in one regional language, most recent first — /<code>/blog index. */
export function getPublishedRegionalPosts(code: RegionalLang) {
  return prisma.blogPost.findMany({
    where: { status: "PUBLISHED", slug: { endsWith: `-lang-${code}` } },
    orderBy: { publishedAt: "desc" },
  });
}

/** Every published regional post, for sitemap.ts. */
export function getAllPublishedRegionalPosts() {
  return prisma.blogPost.findMany({
    where: { status: "PUBLISHED", OR: REGIONAL_SLUG_SUFFIXES.map((suffix) => ({ slug: { endsWith: suffix } })) },
    select: { slug: true, updatedAt: true },
  });
}

/** The published regional version of an English slug (served at /<code>/blog/<englishSlug>), or null. */
export function getPublishedRegionalPost(englishSlug: string, code: RegionalLang) {
  return prisma.blogPost.findFirst({ where: { slug: regionalSlugFor(englishSlug, code), status: "PUBLISHED" } });
}

/** Which regional languages an English slug is published in, in the series order. */
export async function getPublishedRegionalLanguages(englishSlug: string): Promise<RegionalLang[]> {
  const rows = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED", slug: { in: REGIONAL_LANG_CODES.map((code) => regionalSlugFor(englishSlug, code)) } },
    select: { slug: true },
  });
  const found = new Set(rows.map((row) => row.slug));
  return REGIONAL_LANG_CODES.filter((code) => found.has(regionalSlugFor(englishSlug, code)));
}

/** Every post regardless of status, most recently updated first — the admin list view. */
export function getAllPostsForAdmin() {
  return prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
}

/** A single post by id regardless of status — admin edit/preview. */
export function getPostById(id: string) {
  return prisma.blogPost.findUnique({ where: { id } });
}
