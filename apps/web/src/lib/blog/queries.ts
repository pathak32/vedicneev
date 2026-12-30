import { prisma } from "@vedicneev/db";

import { HINDI_SLUG_SUFFIX, hindiSlugFor } from "./sainik/constants";

/**
 * Hindi posts are ordinary BlogPost rows whose slug ends with "-hi" (see
 * src/lib/blog/sainik/constants.ts); they are served under /hi/blog and
 * kept out of the English /blog list and route. No schema change needed.
 */
const notHindi = { NOT: { slug: { endsWith: HINDI_SLUG_SUFFIX } } };
const onlyHindi = { slug: { endsWith: HINDI_SLUG_SUFFIX } };

/** Published English posts, most recent first — used by the public /blog index and sitemap.ts. */
export function getPublishedPosts() {
  return prisma.blogPost.findMany({
    where: { status: "PUBLISHED", ...notHindi },
    orderBy: { publishedAt: "desc" },
  });
}

/** A single published English post by slug, or null — the public /blog/[slug] route 404s when this is null. */
export function getPublishedPostBySlug(slug: string) {
  return prisma.blogPost.findFirst({ where: { slug, status: "PUBLISHED", ...notHindi } });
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

/** True when the English original of a Hindi twin is published (for hreflang on /hi/blog pages). */
export async function hasPublishedEnglishPost(englishSlug: string) {
  const count = await prisma.blogPost.count({ where: { slug: englishSlug, status: "PUBLISHED" } });
  return count > 0;
}

/** Every post regardless of status, most recently updated first — the admin list view. */
export function getAllPostsForAdmin() {
  return prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
}

/** A single post by id regardless of status — admin edit/preview. */
export function getPostById(id: string) {
  return prisma.blogPost.findUnique({ where: { id } });
}
