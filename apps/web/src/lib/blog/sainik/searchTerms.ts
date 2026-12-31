/**
 * The words parents type into Google about Sainik School and AISSEE, from the
 * 31 Dec 2026 research ("Sainik School: what parents search online"). Every
 * Sainik School 2027 post queued after that research must use them, and the
 * pre-publish check holds a post that doesn't:
 *
 * - the title names the exam (Sainik School or AISSEE) AND one search phrase
 * - the excerpt (the meta description) uses at least one search phrase
 * - the post has a "Questions parents ask" section with at least 3 questions,
 *   each a "### ...?" heading, and at least one question uses a search phrase
 *
 * Hindi posts use the Hindi list: Hindi words in Devanagari only (never
 * Romanized, the owner's rule), exam words in English letters as parents type
 * them (admit card, cut off, mock test).
 *
 * Kept free of imports so the check can be unit tested on its own.
 */

export type SearchLang = "en" | "hi";

/** The exam itself: one of these must be in every title. */
export const EXAM_WORDS: Record<SearchLang, string[]> = {
  en: ["sainik school", "aissee"],
  hi: ["सैनिक स्कूल", "aissee"],
};

/** What parents search for, by topic (lower case; matched case-insensitively). */
export const SEARCH_PHRASES: Record<SearchLang, string[]> = {
  en: [
    // dates
    "exam date", "exam timing", "admit card", "city slip", "city intimation slip", "hall ticket",
    // eligibility, seats, schools
    "age limit", "eligibility", "seats", "reservation", "home state", "school list", "best sainik school",
    "new sainik school", "fees", "scholarship",
    // pattern and syllabus
    "syllabus", "exam pattern", "marking scheme", "negative marking", "qualifying marks", "pass marks",
    // cut-off
    "cut off", "cut-off", "merit list", "selection",
    // preparation
    "preparation", "how to prepare", "without coaching", "study plan", "time table", "revision", "tips", "trick",
    "shortcut", "questions", "solved questions", "solved examples", "practice questions", "important questions",
    "most important", "expected questions",
    // material
    "previous year paper", "previous year question", "pyq", "model paper", "sample paper", "mock test",
    "test series", "omr sheet", "question bank", "answer key",
    // after the exam
    "result", "counselling", "choice filling", "medical test", "documents",
  ],
  hi: [
    // dates
    "पेपर कब", "परीक्षा कब", "exam date", "admit card", "कब आएगा", "city slip", "परीक्षा का समय",
    // eligibility, seats, schools
    "उम्र", "आयु सीमा", "योग्यता", "सीट", "आरक्षण", "स्कूलों की सूची", "कितने सैनिक स्कूल", "फीस",
    "नए सैनिक स्कूल", "new sainik school",
    // pattern and syllabus
    "सिलेबस", "syllabus", "पैटर्न", "pattern", "negative marking", "पास होने के लिए", "कितने नंबर",
    // cut-off
    "cut off", "कट ऑफ", "merit list", "सिलेक्शन", "चयन",
    // preparation
    "तैयारी", "कैसे करें", "बिना कोचिंग", "टाइम टेबल", "revision", "रिवीज़न", "ट्रिक", "trick", "shortcut",
    "प्रश्न", "सवाल", "हल सहित", "हल किए गए", "ज़रूरी सवाल", "महत्वपूर्ण प्रश्न", "practice questions",
    // material
    "पिछले साल के पेपर", "पिछले साल", "previous year", "model paper", "sample paper", "mock test",
    "test series", "omr sheet", "question bank", "answer key",
    // after the exam
    "result", "रिज़ल्ट", "counselling", "काउंसलिंग", "choice filling", "मेडिकल", "दस्तावेज़",
  ],
};

/** The heading that opens a post's FAQ, by language. */
export const FAQ_HEADINGS: Record<SearchLang, string> = {
  en: "Questions parents ask",
  hi: "माता-पिता के आम सवाल",
};

export const FAQ_MIN_QUESTIONS = 3;

function hasAny(text: string, words: string[]): boolean {
  const lower = text.toLowerCase();
  return words.some((w) => lower.includes(w));
}

export interface FaqEntry {
  question: string;
  answer: string;
}

/**
 * The questions and answers in a post's FAQ section: each "### question"
 * under the FAQ heading, with the plain text that follows it (links reduced
 * to their words, bold marks removed). Empty when the post has no FAQ.
 * Also used by the blog pages for FAQPage structured data.
 */
export function faqFromMarkdown(content: string): FaqEntry[] {
  const lines = content.split("\n");
  const start = lines.findIndex((l) => /^##\s+/.test(l) && Object.values(FAQ_HEADINGS).some((h) => l.replace(/^##\s+/, "").trim() === h));
  if (start < 0) return [];
  const entries: FaqEntry[] = [];
  let current: FaqEntry | null = null;
  for (const line of lines.slice(start + 1)) {
    if (/^##\s+/.test(line)) break;
    const q = line.match(/^###\s+(.+)$/);
    if (q) {
      current = { question: q[1]!.trim(), answer: "" };
      entries.push(current);
      continue;
    }
    if (current && line.trim()) {
      const plain = line
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\*\*/g, "")
        .replace(/^[-*]\s+/, "")
        .trim();
      current.answer = current.answer ? `${current.answer} ${plain}` : plain;
    }
  }
  return entries.filter((e) => e.question && e.answer);
}

/**
 * The content with its parents' FAQ section taken out. Regional versions are
 * compared with the English post without it, since the FAQ was added after
 * they were translated.
 */
export function withoutFaq(content: string): string {
  const lines = content.split("\n");
  const start = lines.findIndex((l) => /^##\s+/.test(l) && Object.values(FAQ_HEADINGS).some((h) => l.replace(/^##\s+/, "").trim() === h));
  if (start < 0) return content;
  let end = lines.findIndex((l, i) => i > start && /^##\s+/.test(l));
  if (end < 0) end = lines.length;
  return [...lines.slice(0, start), ...lines.slice(end)].join("\n");
}

/** Search-word problems for one language version of a post; empty when it passes. */
export function searchTermProblems(post: { title: string; excerpt: string; content: string }, lang: SearchLang): string[] {
  const problems: string[] = [];
  const phrases = SEARCH_PHRASES[lang];
  if (!hasAny(post.title, EXAM_WORDS[lang])) problems.push("title does not name Sainik School or AISSEE");
  if (!hasAny(post.title, phrases)) problems.push("title has no parent search phrase");
  if (!hasAny(post.excerpt, phrases)) problems.push("excerpt has no parent search phrase");
  const faq = faqFromMarkdown(post.content);
  if (faq.length === 0) problems.push(`no "${FAQ_HEADINGS[lang]}" section`);
  else {
    if (faq.length < FAQ_MIN_QUESTIONS) problems.push(`only ${faq.length} FAQ question(s)`);
    if (faq.some((e) => !/[?？]$/.test(e.question))) problems.push("an FAQ heading is not a question");
    if (!faq.some((e) => hasAny(e.question, phrases))) problems.push("no FAQ question uses a parent search phrase");
  }
  return problems;
}

/**
 * Posts that went live before the search-word rule (31 Dec 2026). The rule
 * is not applied to them: the autopilot never republishes a live post, and
 * changing a live page waits for the owner's yes.
 */
export const PUBLISHED_BEFORE_SEARCH_RULE = new Set([
  "aissee-2027-class-6-30-day-new-year-plan",
  "aissee-2027-class-9-30-day-new-year-plan",
  "aissee-2027-class-6-paper-on-one-page",
  "aissee-2027-class-9-paper-on-one-page",
  "aissee-25-percent-rule-section-pass-mark",
]);
