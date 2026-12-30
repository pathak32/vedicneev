import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@vedicneev/ui";

import { getPublishedRegionalPosts } from "@/lib/blog/queries";
import { REGIONAL_LANGUAGES, isRegionalLang, parseRegionalSlug } from "@/lib/blog/sainik/languages";

export const revalidate = 3600;

/**
 * Blog index for one of the other AISSEE 2027 Class 6 paper languages
 * (/bn/blog, /ur/blog, ...). Any other first segment 404s here; real top-level
 * routes like /hi or /login are static folders and win over this one.
 */
export async function generateMetadata({ params }: { params: { lang: string } }): Promise<Metadata> {
  if (!isRegionalLang(params.lang)) return {};
  const language = REGIONAL_LANGUAGES[params.lang];
  const title = `Vedic Neev blog in ${language.english} (${language.name}): Sainik School 2027`;
  const description = `Sainik School AISSEE 2027 (31 January 2027) preparation articles in ${language.english}.`;
  return {
    title,
    description,
    alternates: { canonical: `/${params.lang}/blog` },
    openGraph: { title, description, url: `/${params.lang}/blog`, locale: language.locale.replace("-", "_") },
  };
}

export default async function RegionalBlogIndexPage({ params }: { params: { lang: string } }) {
  if (!isRegionalLang(params.lang)) notFound();
  const code = params.lang;
  const language = REGIONAL_LANGUAGES[code];
  const posts = await getPublishedRegionalPosts(code);

  return (
    <div lang={code} dir={language.dir} className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 md:px-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
          Vedic Neev blog: {language.name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-base" dir="ltr" lang="en">
          Sainik School 2027 articles in {language.english}.{" "}
          <Link href="/blog" className="font-medium text-primary hover:underline">
            English blog
          </Link>{" "}
          ·{" "}
          <Link href="/hi/blog" className="font-medium text-primary hover:underline">
            हिंदी ब्लॉग
          </Link>
        </p>
      </div>

      {posts.length === 0 ? (
        <div dir="ltr" lang="en" className="rounded-lg border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          No {language.english} articles are published yet. They follow the English series, so check back soon.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const parsed = parseRegionalSlug(post.slug);
            if (!parsed) return null;
            return (
              <Link key={post.id} href={`/${code}/blog/${parsed.englishSlug}`} className="block h-full">
                <Card className="h-full transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg">
                  <CardHeader>
                    <Badge variant="outline" className="w-fit text-[10px]">
                      {post.category}
                    </Badge>
                    <CardTitle className="text-base leading-snug">{post.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
                    {post.publishedAt ? (
                      <p className="mt-3 text-xs text-muted-foreground">
                        {post.publishedAt.toLocaleDateString(language.locale, { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
