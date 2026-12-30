import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BlogArticle } from "@/components/blog/BlogArticle";
import { getPublishedHindiPostByEnglishSlug, hasPublishedEnglishPost } from "@/lib/blog/queries";
import { SITE_NAME, SITE_URL } from "@/lib/siteConfig";

export const revalidate = 3600;

/** Hindi twin of /blog/[slug]. The row's slug is "<slug>-hi"; the URL uses the English slug. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await getPublishedHindiPostByEnglishSlug(params.slug);
  if (!post) return {};
  const english = await hasPublishedEnglishPost(params.slug);

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/hi/blog/${params.slug}`,
      ...(english ? { languages: { en: `/blog/${params.slug}`, hi: `/hi/blog/${params.slug}`, "x-default": `/blog/${params.slug}` } } : {}),
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `/hi/blog/${params.slug}`,
      locale: "hi_IN",
      publishedTime: post.publishedAt?.toISOString(),
    },
    twitter: { title: post.title, description: post.excerpt },
  };
}

export default async function HindiBlogPostPage({ params }: { params: { slug: string } }) {
  const post = await getPublishedHindiPostByEnglishSlug(params.slug);
  if (!post) notFound();
  const english = await hasPublishedEnglishPost(params.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    inLanguage: "hi-IN",
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/hi/blog/${params.slug}` },
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
  };

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- static JSON-LD, not a loaded script */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BlogArticle
        post={post}
        lang="hi"
        otherLanguage={english ? { href: `/blog/${params.slug}`, label: "Read this article in English" } : undefined}
      />
    </>
  );
}
