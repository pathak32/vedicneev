import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { BlogArticle } from "@/components/blog/BlogArticle";
import { getPublishedHindiPostByEnglishSlug, getPublishedPostBySlug } from "@/lib/blog/queries";
import { englishSlugFor, isHindiSlug } from "@/lib/blog/sainik/constants";
import { SITE_NAME, SITE_URL } from "@/lib/siteConfig";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  if (isHindiSlug(params.slug)) return {};
  const post = await getPublishedPostBySlug(params.slug);
  if (!post) return {};
  const hindi = await getPublishedHindiPostByEnglishSlug(post.slug);

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/blog/${post.slug}`,
      // Only posts with a published Hindi twin get hreflang, so it never
      // points at a page that 404s.
      ...(hindi ? { languages: { en: `/blog/${post.slug}`, hi: `/hi/blog/${post.slug}`, "x-default": `/blog/${post.slug}` } } : {}),
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `/blog/${post.slug}`,
      locale: "en_IN",
      publishedTime: post.publishedAt?.toISOString(),
    },
    twitter: { title: post.title, description: post.excerpt },
  };
}

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  // Hindi rows are stored as "<slug>-hi"; their public home is /hi/blog/<slug>.
  if (isHindiSlug(params.slug)) permanentRedirect(`/hi/blog/${englishSlugFor(params.slug)}`);

  const post = await getPublishedPostBySlug(params.slug);
  if (!post) notFound();
  const hindi = await getPublishedHindiPostByEnglishSlug(post.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    inLanguage: "en-IN",
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/blog/${post.slug}` },
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
  };

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- static JSON-LD, not a loaded script */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BlogArticle post={post} otherLanguage={hindi ? { href: `/hi/blog/${post.slug}`, label: "यह लेख हिंदी में पढ़ें" } : undefined} />
    </>
  );
}
