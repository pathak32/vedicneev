import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@vedicneev/ui";

import { getPublishedHindiPosts } from "@/lib/blog/queries";
import { englishSlugFor } from "@/lib/blog/sainik/constants";

export const revalidate = 3600;

const title = "वैदिक नींव ब्लॉग: सैनिक स्कूल 2027 की तैयारी";
const description =
  "AISSEE 2027 (31 जनवरी 2027) की तैयारी के लिए हिंदी में लेख: परीक्षा पैटर्न, हर विषय की रणनीति, मॉक टेस्ट और अभिभावकों के लिए मार्गदर्शन।";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/hi/blog", languages: { en: "/blog", hi: "/hi/blog", "x-default": "/blog" } },
  openGraph: { title, description, url: "/hi/blog", locale: "hi_IN" },
};

export default async function HindiBlogIndexPage() {
  const posts = await getPublishedHindiPosts();

  return (
    <div lang="hi" className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 md:px-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">वैदिक नींव ब्लॉग</h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-base">
          सैनिक स्कूल 2027 की तैयारी के लिए हिंदी में लेख।{" "}
          <Link href="/blog" className="font-medium text-primary hover:underline">
            English blog
          </Link>
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          अभी कोई लेख प्रकाशित नहीं हुआ है, जल्द ही देखें।
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.id} href={`/hi/blog/${englishSlugFor(post.slug)}`} className="block h-full">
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
                      {post.publishedAt.toLocaleDateString("hi-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
