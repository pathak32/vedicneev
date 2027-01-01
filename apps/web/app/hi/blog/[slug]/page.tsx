import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BlogArticle } from "@/components/blog/BlogArticle";
import { vedicMindCrossLinkFor } from "@/lib/blog/sainik/crossLinks";
import { faqFromMarkdown } from "@/lib/blog/sainik/searchTerms";
import { getPublishedHindiPostByEnglishSlug, getPublishedRegionalLanguages, hasPublishedEnglishPost } from "@/lib/blog/queries";
import { articleLanguages, otherVersionLinks } from "@/lib/blog/sainik/hreflang";
import { SITE_NAME, SITE_URL } from "@/lib/siteConfig";

export const revalidate = 3600;

/** Hindi twin of /blog/[slug]. The row's slug is "<slug>-hi"; the URL uses the English slug. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await getPublishedHindiPostByEnglishSlug(params.slug);
  if (!post) return {};
  const [english, regional] = await Promise.all([hasPublishedEnglishPost(params.slug), getPublishedRegionalLanguages(params.slug)]);

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/hi/blog/${params.slug}`,
      ...(english || regional.length > 0
        ? { languages: articleLanguages(params.slug, { english, hindi: true, regional }) }
        : {}),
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
  const [english, regional] = await Promise.all([hasPublishedEnglishPost(params.slug), getPublishedRegionalLanguages(params.slug)]);
  const moreLanguages = otherVersionLinks(params.slug, "hi", { english: false, hindi: true, regional });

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

  // The "Questions parents ask" section of a Sainik School post, as FAQPage data for search engines.
  const faq = faqFromMarkdown(post.content);
  const faqLd =
    faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: "hi-IN",
          mainEntity: faq.map((entry) => ({
            "@type": "Question",
            name: entry.question,
            acceptedAnswer: { "@type": "Answer", text: entry.answer },
          })),
        }
      : null;

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- static JSON-LD, not a loaded script */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {faqLd ? (
        // eslint-disable-next-line @next/next/no-sync-scripts -- static JSON-LD, not a loaded script
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      ) : null}
      <BlogArticle
        post={post}
        lang="hi"
        otherLanguage={english ? { href: `/blog/${params.slug}`, label: "Read this article in English" } : undefined}
        moreLanguages={moreLanguages}
        moreOnThis={vedicMindCrossLinkFor(params.slug, "hi") ?? undefined}
      />
    </>
  );
}
