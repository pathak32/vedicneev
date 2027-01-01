import Link from "next/link";
import { Badge } from "@vedicneev/ui";

import { renderMarkdown, splitMarkdownAtMidpoint } from "@/lib/blog/markdown";
import { SAINIK_BLOG_CATEGORY_EN, SAINIK_BLOG_CATEGORY_HI } from "@/lib/blog/sainik/constants";
import { REGIONAL_LANGUAGES, REGIONAL_SAINIK_CATEGORY_SET, isRegionalLang, type RegionalLang } from "@/lib/blog/sainik/languages";
import { BlogCtaBanner } from "./BlogCtaBanner";
import { SainikBlogBanner, SainikCountdownLine } from "./SainikBlogBanner";

export interface BlogArticlePost {
  title: string;
  category: string;
  content: string;
  publishedAt: Date | null;
  status?: "DRAFT" | "PUBLISHED";
}

export interface BlogArticleProps {
  post: BlogArticlePost;
  /**
   * Page language; "hi" sets lang="hi" and Hindi labels. A regional code
   * (bn, ur, ...) sets lang and dir; its banner and countdown stay in English
   * because those strings have not been translated. Defaults to English.
   */
  lang?: "en" | "hi" | RegionalLang;
  /** Link to the same article in the other language, when that version is published. */
  otherLanguage?: { href: string; label: string };
  /** Links to the article in further languages, each labelled in its own script. */
  moreLanguages?: { href: string; label: string }[];
  /**
   * "More on this" link to the matching skill page on vedicmindai.in (Sainik
   * series, see src/lib/blog/sainik/crossLinks.ts). Shown after the article.
   */
  moreOnThis?: { href: string; label: string };
}

/** Shared renderer for a full article — used by /blog/[slug], /hi/blog/[slug] (public) and /admin/blogs/[id]/preview (draft). */
export function BlogArticle({ post, lang = "en", otherLanguage, moreLanguages, moreOnThis }: BlogArticleProps) {
  // Splits at the middle `##` heading so the mid-article CTA lands on a
  // real section boundary, never mid-sentence — see splitMarkdownAtMidpoint's
  // own comment for the short-post fallback (no `after` half at all).
  const { before, after } = splitMarkdownAtMidpoint(post.content);
  const beforeHtml = renderMarkdown(before);
  const afterHtml = after ? renderMarkdown(after) : null;

  // The Sainik School 2027 series swaps the generic store banner for the
  // Sainik page banner and shows a live "days left" line, so every post
  // carries the 31 January 2027 deadline even weeks after it was written.
  const isSainik =
    post.category === SAINIK_BLOG_CATEGORY_EN ||
    post.category === SAINIK_BLOG_CATEGORY_HI ||
    REGIONAL_SAINIK_CATEGORY_SET.has(post.category);
  const uiLang = lang === "hi" ? "hi" : "en";
  const cta = isSainik ? (
    <div dir="ltr" lang={uiLang}>
      <SainikBlogBanner lang={uiLang} />
    </div>
  ) : (
    <BlogCtaBanner />
  );
  const regional = isRegionalLang(lang) ? REGIONAL_LANGUAGES[lang] : null;
  const dateLocale = regional ? regional.locale : lang === "hi" ? "hi-IN" : "en-IN";
  const dir = regional?.dir ?? "ltr";

  return (
    <article lang={lang} dir={dir} className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12 md:px-8">
      {post.status === "DRAFT" ? (
        <div className="rounded-md border border-dashed border-amber-500/50 bg-amber-500/10 px-3 py-2 text-center text-xs font-medium text-amber-700 dark:text-amber-400">
          Draft preview — not visible on the public site until published.
        </div>
      ) : null}

      <header className="flex flex-col gap-3">
        <Badge variant="outline" className="w-fit text-xs">
          {post.category}
        </Badge>
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-4xl">
          {post.title}
        </h1>
        {post.publishedAt ? (
          <p className="text-sm text-muted-foreground">
            {post.publishedAt.toLocaleDateString(dateLocale, { day: "numeric", month: "long", year: "numeric" })}
          </p>
        ) : null}
        {isSainik ? (
          <div dir="ltr" lang={uiLang} className="w-fit">
            <SainikCountdownLine lang={uiLang} />
          </div>
        ) : null}
        {otherLanguage ? (
          <Link href={otherLanguage.href} className="w-fit text-sm font-medium text-primary hover:underline">
            {otherLanguage.label}
          </Link>
        ) : null}
        {moreLanguages && moreLanguages.length > 0 ? (
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {moreLanguages.map((link) => (
              <Link key={link.href} href={link.href} className="font-medium text-primary hover:underline">
                {link.label}
              </Link>
            ))}
          </p>
        ) : null}
      </header>

      {/*
        Rendered from Markdown authored only through the password-gated
        /admin panel (see middleware.ts) or the reviewed Sainik series queue
        in src/lib/blog/sainik — same trust model as the SVG figure markup in
        QuestionCanvas.tsx. Never point this at user-submitted content. See
        src/lib/blog/markdown.ts.
      */}
      <div
        className="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-bold prose-a:text-primary"
        dangerouslySetInnerHTML={{ __html: beforeHtml }}
      />

      {cta}

      {afterHtml ? (
        <div
          className="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-bold prose-a:text-primary"
          dangerouslySetInnerHTML={{ __html: afterHtml }}
        />
      ) : null}

      {cta}

      {moreOnThis ? (
        <aside dir="ltr" lang={uiLang} className="rounded-lg border border-border bg-muted/40 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {uiLang === "hi" ? "इस पर और" : "More on this"}
          </p>
          <a
            href={moreOnThis.href}
            target="_blank"
            rel="noopener"
            className="mt-1 block text-sm font-semibold text-primary hover:underline"
          >
            {moreOnThis.label}
          </a>
        </aside>
      ) : null}
    </article>
  );
}
