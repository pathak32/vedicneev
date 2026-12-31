import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { BlogArticle } from "@/components/blog/BlogArticle";
import { vedicMindCrossLinkFor } from "@/lib/blog/sainik/crossLinks";
import { faqFromMarkdown } from "@/lib/blog/sainik/searchTerms";
import { getPublishedHindiPostByEnglishSlug, getPublishedPostBySlug, getPublishedRegionalLanguages } from "@/lib/blog/queries";
import { englishSlugFor, isHindiSlug } from "@/lib/blog/sainik/constants";
import { articleLanguages, otherVersionLinks } from "@/lib/blog/sainik/hreflang";
import { parseRegionalSlug } from "@/lib/blog/sainik/languages";
import { SITE_NAME, SITE_URL } from "@/lib/siteConfig";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  if (isHindiSlug(params.slug) || parseRegionalSlug(params.slug)) return {};
  const post = await getPublishedPostBySlug(params.slug);
  if (!post) return {};
  const [hindi, regional] = await Promise.all([getPublishedHindiPostByEnglishSlug(post.slug), getPublishedRegionalLanguages(post.slug)]);

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/blog/${post.slug}`,
      // Only posts with a published translation get hreflang, and only the
      // published versions are listed, so it never points at a page that 404s.
      ...(hindi || regional.length > 0
        ? { languages: articleLanguages(post.slug, { english: true, hindi: Boolean(hindi), regional }) }
        : {}),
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
  // Regional rows are stored as "<slug>-lang-<code>"; their home is /<code>/blog/<slug>.
  const regionalRow = parseRegionalSlug(params.slug);
  if (regionalRow) permanentRedirect(`/${regionalRow.code}/blog/${regionalRow.englishSlug}`);

  const post = await getPublishedPostBySlug(params.slug);
  if (!post) notFound();
  const [hindi, regional] = await Promise.all([getPublishedHindiPostByEnglishSlug(post.slug), getPublishedRegionalLanguages(post.slug)]);
  const moreLanguages = otherVersionLinks(post.slug, "en", { english: true, hindi: false, regional });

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

  // The "Questions parents ask" section of a Sainik School post, as FAQPage data for search engines.
  const faq = faqFromMarkdown(post.content);
  const faqLd =
    faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: "en-IN",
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
        otherLanguage={hindi ? { href: `/hi/blog/${post.slug}`, label: "यह लेख हिंदी में पढ़ें" } : undefined}
        moreLanguages={moreLanguages}
        moreOnThis={vedicMindCrossLinkFor(params.slug, "en") ?? undefined}
      />
    </>
  );
}
