import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BlogArticle } from "@/components/blog/BlogArticle";
import { vedicMindCrossLinkFor } from "@/lib/blog/sainik/crossLinks";
import {
  getPublishedHindiPostByEnglishSlug,
  getPublishedRegionalLanguages,
  getPublishedRegionalPost,
  hasPublishedEnglishPost,
} from "@/lib/blog/queries";
import { articleLanguages, otherVersionLinks } from "@/lib/blog/sainik/hreflang";
import { REGIONAL_LANGUAGES, isRegionalLang, type RegionalLang } from "@/lib/blog/sainik/languages";
import { SITE_NAME, SITE_URL } from "@/lib/siteConfig";

export const revalidate = 3600;

/**
 * Regional-language version of /blog/[slug] (/bn/blog/<slug>, /ur/blog/<slug>, ...).
 * The row's slug is "<slug>-lang-<code>"; the URL uses the English slug.
 */
async function load(code: string, slug: string) {
  if (!isRegionalLang(code)) return null;
  const post = await getPublishedRegionalPost(slug, code);
  if (!post) return null;
  const [english, hindi, regional] = await Promise.all([
    hasPublishedEnglishPost(slug),
    getPublishedHindiPostByEnglishSlug(slug).then(Boolean),
    getPublishedRegionalLanguages(slug),
  ]);
  return { code: code as RegionalLang, post, versions: { english, hindi, regional } };
}

export async function generateMetadata({ params }: { params: { lang: string; slug: string } }): Promise<Metadata> {
  const found = await load(params.lang, params.slug);
  if (!found) return {};
  const { code, post, versions } = found;
  const url = `/${code}/blog/${params.slug}`;
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: url, languages: articleLanguages(params.slug, versions) },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url,
      locale: REGIONAL_LANGUAGES[code].locale.replace("-", "_"),
      publishedTime: post.publishedAt?.toISOString(),
    },
    twitter: { title: post.title, description: post.excerpt },
  };
}

export default async function RegionalBlogPostPage({ params }: { params: { lang: string; slug: string } }) {
  const found = await load(params.lang, params.slug);
  if (!found) notFound();
  const { code, post, versions } = found;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    inLanguage: REGIONAL_LANGUAGES[code].locale,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/${code}/blog/${params.slug}` },
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
  };

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- static JSON-LD, not a loaded script */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BlogArticle
        post={post}
        lang={code}
        moreLanguages={otherVersionLinks(params.slug, code, versions)}
        moreOnThis={vedicMindCrossLinkFor(params.slug, "en") ?? undefined}
      />
    </>
  );
}
