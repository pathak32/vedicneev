import { HINDI_SLUG_SUFFIX, SAINIK_BLOG_CATEGORY_EN, SAINIK_BLOG_CATEGORY_HI } from "./constants";
import { crossLinkProblems } from "./crossLinks";
import { PUBLISHED_BEFORE_SEARCH_RULE, searchTermProblems } from "./searchTerms";
import type { SainikLang, SainikPostVersion } from "./types";

/**
 * The pre-publish check every Sainik School 2027 post must pass before the
 * autopilot puts it live. A post that fails is held (left unpublished and
 * reported by the cron route), never published. Same rules as the review
 * script the series was checked with before it was queued:
 *
 * - only links to our own pages, VedicMindAI and NTA, from a fixed list
 * - the pattern page and store are linked; a Class 6 post links the ₹99 pack
 *   twice, a Class 9-only post never does
 * - the exam date (31 January 2027) and the key phrase are present
 * - Hindi posts are written in Devanagari, with no Romanized Hindi words
 * - no stray characters that break the Markdown, sane length
 * - the post has its "more on this" link to a VedicMindAI page (crossLinks.ts)
 * - the title, excerpt and a "Questions parents ask" section use the words
 *   parents search for (searchTerms.ts)
 */

export const ALLOWED_LINKS = [
  "https://www.vedicneev.com/exam/live/aissee-class-6",
  "https://www.vedicneev.com/exam/live/aissee-class-9",
  "https://www.vedicneev.com/exam-boards/aissee",
  "https://www.vedicneev.com/store",
  "https://www.vedicneev.com/practice",
  "https://www.vedicneev.com/exam/aissee-class-6-demo/omr/print",
  "https://www.vedicneev.com/go/sainik-99",
  "https://www.vedicmindai.in/?utm_source=vedicneev&utm_medium=blog&utm_campaign=sainik_newyear",
  "https://www.vedicmindai.in/?utm_source=vedicneev&utm_medium=blog&utm_campaign=sainik_newyear_hi",
  "https://exams.nta.nic.in/sainik-school-society/",
] as const;

const PACK_LINK = "vedicneev.com/go/sainik-99";

const ROMANIZED_HINDI =
  /\b(sapna|sapne|haqeeqat|hakikat|padhai|padhna|bachche|bacche|aur|kya|nahi|nahin|karein|kijiye|samay|pariksha|taiyari|tayari|safalta|mehnat|zaroor|jaroor|hai|hain|lekin|bhi)\b/i;

const WRONG_FACTS: RegExp[] = [
  /negative marking (is|will be) (applied|there)/i,
  /\bthere is negative marking/i,
  /\b(30|29|1) January 2027[\s\S]{0,20}(exam|paper)/i,
  /AISSEE 2026/i,
  /2 ?: ?00 to 5 ?: ?00 pm[\s\S]{0,40}Class 6/i,
];

export interface CheckResult {
  ok: boolean;
  problems: string[];
}

export function prePublishCheck(post: SainikPostVersion & { slug: string; category: string }, lang: SainikLang): CheckResult {
  const problems: string[] = [];
  const body = post.content;
  const all = `${post.title}\n${post.excerpt}\n${body}`;

  if (!post.title.trim()) problems.push("missing title");
  if (!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(post.slug)) problems.push("bad slug");
  const englishSlug = lang === "hi" && post.slug.endsWith(HINDI_SLUG_SUFFIX) ? post.slug.slice(0, -HINDI_SLUG_SUFFIX.length) : post.slug;
  problems.push(...crossLinkProblems(englishSlug));
  if (!PUBLISHED_BEFORE_SEARCH_RULE.has(englishSlug)) problems.push(...searchTermProblems(post, lang));
  const wantCategory = lang === "en" ? SAINIK_BLOG_CATEGORY_EN : SAINIK_BLOG_CATEGORY_HI;
  if (post.category !== wantCategory) problems.push("wrong category");
  if (post.excerpt.length < 120 || post.excerpt.length > 170) problems.push(`excerpt length ${post.excerpt.length}`);
  if (all.includes("`") || all.includes("${")) problems.push("backtick or template marker");
  if (/[\u2013\u2014]/.test(all)) problems.push("dash character");

  for (const match of body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
    const url = match[1]!;
    if (!(ALLOWED_LINKS as readonly string[]).includes(url)) problems.push(`link not allowed: ${url}`);
  }
  if (/https?:\/\/(?![^)\s]*(vedicneev|vedicmindai|nta\.nic\.in|nta\.ac\.in))/.test(body)) problems.push("link to another site");
  if (!body.includes("vedicneev.com/exam-boards/aissee")) problems.push("no exam pattern link");
  if (!body.includes("vedicneev.com/store")) problems.push("no store link");

  const class6 = body.includes("aissee-class-6");
  const class9 = body.includes("aissee-class-9");
  if (!class6 && !class9) problems.push("no mock test link");
  const packLinks = body.split(PACK_LINK).length - 1;
  if (class6 && packLinks < 2) problems.push(`Class 6 post with ${packLinks} ₹99 pack link(s)`);
  if (!class6 && packLinks > 0) problems.push("Class 9-only post links the Class 6 ₹99 pack");

  if (!/31 January|31 जनवरी/.test(body)) problems.push("no exam date");

  if (lang === "en") {
    if (!body.toLowerCase().includes("dream into reality")) problems.push("no key phrase");
    if (body.includes("utm_campaign=sainik_newyear_hi")) problems.push("Hindi tracking link in English post");
  } else {
    if (!body.includes("सपना हकीकत")) problems.push("no Hindi key phrase");
    const roman = body.match(ROMANIZED_HINDI);
    if (roman) problems.push(`Romanized Hindi word: ${roman[0]}`);
    if (body.includes("utm_campaign=sainik_newyear)")) problems.push("English tracking link in Hindi post");
    const devanagari = (body.match(/[\u0900-\u097F]/g) ?? []).length;
    const latin = (body.match(/[A-Za-z]/g) ?? []).length;
    if (devanagari < latin) problems.push(`too little Devanagari (${devanagari} vs ${latin} Latin letters)`);
  }

  for (const pattern of WRONG_FACTS) {
    if (pattern.test(body)) problems.push(`possible wrong fact: ${pattern.source}`);
  }

  const words = body.replace(/\(https?:\/\/[^)]+\)/g, "").split(/\s+/).filter(Boolean).length;
  if (words < 400 || words > 2500) problems.push(`length ${words} words`);

  return { ok: problems.length === 0, problems };
}
