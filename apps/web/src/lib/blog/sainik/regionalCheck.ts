import { ALLOWED_LINKS } from "./check";
import { crossLinkProblems } from "./crossLinks";
import { withoutFaq } from "./searchTerms";
import { REGIONAL_SAINIK_CATEGORIES, type RegionalLang } from "./languages";

/**
 * Pre-publish check for a regional-language post, run by the autopilot
 * before it goes live (a failing post is held, never published). Same rules
 * the translations were reviewed with: the post must carry exactly the
 * English original's links, its key numbers and the exam date, keep the
 * same section headings, be written mainly in its own script, and hold no
 * Hindi text (outside Marathi) or characters that break the Markdown.
 */

const SCRIPT_RANGES: Record<RegionalLang, string> = {
  bn: "\u0980-\u09FF",
  as: "\u0980-\u09FF",
  mr: "\u0900-\u097F",
  te: "\u0C00-\u0C7F",
  ta: "\u0B80-\u0BFF",
  gu: "\u0A80-\u0AFF",
  kn: "\u0C80-\u0CFF",
  or: "\u0B00-\u0B7F",
  ml: "\u0D00-\u0D7F",
  pa: "\u0A00-\u0A7F",
  ur: "\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF",
};

export interface RegionalCheckInput {
  /** The English slug this version translates. */
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  content: string;
}

export interface CheckResult {
  ok: boolean;
  problems: string[];
}

function links(body: string): string[] {
  return Array.from(body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g), (m) => m[1]!).sort();
}

function count(body: string, pattern: RegExp): number {
  return (body.match(pattern) ?? []).length;
}

export function regionalPrePublishCheck(post: RegionalCheckInput, lang: RegionalLang, englishWithFaq: string): CheckResult {
  const englishContent = withoutFaq(englishWithFaq);
  const problems: string[] = [];
  const body = post.content;
  const raw = `${post.title}\n${post.excerpt}\n${body}`;

  if (!post.title.trim() || !post.excerpt.trim() || !post.category.trim()) problems.push("title, excerpt or category is empty");
  problems.push(...crossLinkProblems(post.slug));
  if (post.category !== REGIONAL_SAINIK_CATEGORIES[lang]) problems.push(`category is not the ${lang} series category`);
  if (post.excerpt.length < 80 || post.excerpt.length > 220) problems.push(`excerpt is ${post.excerpt.length} characters (80 to 220)`);
  if (raw.includes("`") || raw.includes("${")) problems.push("backtick or ${ in the text");
  if (/[\u2013\u2014]/.test(raw)) problems.push("en or em dash in the text");

  const mine = links(body);
  const english = links(englishContent);
  if (mine.join("\n") !== english.join("\n")) problems.push("links differ from the English original");
  const allowed = new Set<string>(ALLOWED_LINKS);
  for (const url of mine) if (!allowed.has(url)) problems.push(`link not on the allowed list: ${url}`);

  if (!body.includes("31") || !body.includes("2027")) problems.push("exam date (31 January 2027) missing");
  for (const num of ["125", "300", "150", "₹99"]) {
    if (englishContent.includes(num) && !body.includes(num)) problems.push(`number ${num} missing`);
  }

  const native = count(body, new RegExp(`[${SCRIPT_RANGES[lang]}]`, "g"));
  const latin = count(body.replace(/\(https?:\/\/[^)]+\)/g, ""), /[A-Za-z]/g);
  if (native < 2 * latin) problems.push(`too little ${lang} script (${native} native letters, ${latin} Latin)`);
  // Danda (U+0964/5) is shared by Bengali, Assamese, Odia and Punjabi, so it is not counted as Hindi.
  if (lang !== "mr" && count(body, /[\u0900-\u0963\u0966-\u097F]/g) > 20) problems.push("contains Hindi (Devanagari) text");

  if (count(body, /^## /gm) !== count(englishContent, /^## /gm)) problems.push("number of ## headings differs from the English original");

  const words = body.split(/\s+/).filter(Boolean).length;
  if (words < 300) problems.push(`only ${words} words`);

  return { ok: problems.length === 0, problems };
}
