/**
 * "More on this" links from each Sainik School 2027 post on vedicneev.com to
 * the matching skill page, tool or game on vedicmindai.in.
 *
 * Why: the two sites have different jobs. Vedic Neev prepares a child for one
 * exam; VedicMindAI builds the skills underneath (maths, reasoning, aptitude)
 * with games and tools. The exam posts live only here, and each one points to
 * the VedicMindAI page that trains the skill it is about, so the two sites
 * send readers to each other instead of publishing copies of each other.
 *
 * Every post in the queue must have a link here; the pre-publish check holds
 * a post that has none. Kept free of imports so it can be unit tested.
 */

/** The only VedicMindAI pages a Sainik post may point to (all public, no sign-in). */
export const VEDICMIND_CROSS_LINK_PATHS = [
  "/tools/speed-math-test",
  "/tools/vedic-square-calculator",
  "/games/speed-round",
  "/games/brain-skills-check",
  "/games/daily-puzzle",
  "/games/memory-match",
  "/vedic-science",
  "/life-skills",
] as const;

export type VedicMindCrossLinkPath = (typeof VEDICMIND_CROSS_LINK_PATHS)[number];

const LABELS: Record<VedicMindCrossLinkPath, { en: string; hi: string }> = {
  "/tools/speed-math-test": {
    en: "Take the free 2-minute speed maths test on VedicMindAI",
    hi: "VedicMindAI पर मुफ़्त 2 मिनट का स्पीड मैथ्स टेस्ट दीजिए",
  },
  "/tools/vedic-square-calculator": {
    en: "Practise squares the Vedic way with the free VedicMindAI square tool",
    hi: "VedicMindAI के मुफ़्त टूल से वैदिक तरीके से वर्ग निकालने का अभ्यास कीजिए",
  },
  "/games/speed-round": {
    en: "Play the free VedicMindAI speed round for your daily 10 minutes",
    hi: "रोज़ के 10 मिनट के लिए VedicMindAI का मुफ़्त स्पीड राउंड खेलिए",
  },
  "/games/brain-skills-check": {
    en: "Try the free brain skills check on VedicMindAI",
    hi: "VedicMindAI पर मुफ़्त ब्रेन स्किल्स चेक आज़माइए",
  },
  "/games/daily-puzzle": {
    en: "Solve today's free 2-minute puzzle on VedicMindAI",
    hi: "VedicMindAI पर आज की मुफ़्त 2 मिनट की पहेली हल कीजिए",
  },
  "/games/memory-match": {
    en: "Sharpen recall with the free VedicMindAI memory game",
    hi: "VedicMindAI के मुफ़्त मेमोरी गेम से याद रखने की ताकत बढ़ाइए",
  },
  "/vedic-science": {
    en: "Explore everyday science on VedicMindAI",
    hi: "VedicMindAI पर रोज़मर्रा का विज्ञान समझिए",
  },
  "/life-skills": {
    en: "Build daily habits with the VedicMindAI life skills tracks",
    hi: "VedicMindAI के लाइफ़ स्किल्स ट्रैक से रोज़ की अच्छी आदतें बनाइए",
  },
};

/**
 * Which page each post points to, by the English slug's order in the queue
 * (topic blocks of the series). A slug not listed falls to the brain skills
 * check, but the unit test requires every queue slug to be listed on purpose.
 */
const BY_SLUG: Record<string, VedicMindCrossLinkPath> = {};
function assign(path: VedicMindCrossLinkPath, slugs: string[]): void {
  for (const slug of slugs) BY_SLUG[slug] = path;
}

// Plans, paper overviews, mocks and results: a quick all-round skills check.
assign("/games/brain-skills-check", [
  "aissee-2027-class-6-30-day-new-year-plan",
  "aissee-2027-class-9-30-day-new-year-plan",
  "aissee-2027-class-6-paper-on-one-page",
  "aissee-2027-class-9-paper-on-one-page",
  "aissee-25-percent-rule-section-pass-mark",
  "aissee-no-negative-marking-no-empty-bubble",
  "aissee-2027-last-7-days-revision-plan",
  "aissee-2027-admit-card-city-slip-checklist",
  "aissee-class-6-paper-what-it-rewards",
  "aissee-mock-test-planning-for-january",
  "aissee-20-extra-marks-last-month",
  "aissee-2028-class-4-5-calm-12-month-plan",
  "aissee-2028-class-9-entry-12-month-plan",
  "aissee-mock-test-at-home-like-exam-hall",
  "aissee-mock-score-which-section-to-fix-first",
  "aissee-mock-on-printed-omr-sheet-key-points",
  "aissee-past-papers-last-month-plan",
  "aissee-mock-20-minute-mistake-review",
  "aissee-class-6-vs-class-9-section-weightage",
  "aissee-2027-answer-key-result-counselling",
  "aissee-2028-plan-if-result-disappoints",
  // Intelligence section: reasoning puzzles.
  "aissee-intelligence-section-25-questions-50-marks",
  "sainik-school-intelligence-number-series-key-points",
  "aissee-letter-series-alphabet-position-tricks",
  "aissee-coding-decoding-key-points",
  "aissee-intelligence-analogy-questions",
  "aissee-odd-one-out-spotting-rule-fast",
  "sainik-blood-relations-questions-key-points",
  "aissee-intelligence-direction-sense-turns-shortest-distance",
  "aissee-intelligence-ranking-and-order-questions",
  "aissee-calendar-questions-day-of-any-date",
  "aissee-intelligence-mirror-and-water-images",
  "aissee-paper-folding-cutting-embedded-figures",
  "aissee-venn-diagrams-and-classification",
  "aissee-dice-and-cube-counting-questions",
]);

// Timing and maths: the speed maths test.
assign("/tools/speed-math-test", [
  "aissee-class-6-72-seconds-time-planning",
  "aissee-class-9-180-minutes-five-sections-plan",
  "aissee-class-6-maths-150-marks-key-points",
  "aissee-class-6-fractions-comparison-operations-word-problems",
  "aissee-class-6-lcm-hcf-without-long-lists",
  "sainik-school-class-6-unitary-method",
  "sainik-school-class-6-ratio-and-proportion",
  "aissee-class-6-profit-and-loss-vedic-shortcuts",
  "aissee-class-6-simple-interest-questions",
  "aissee-class-6-average-balancing-method",
  "aissee-class-6-speed-time-distance",
  "aissee-class-6-simplification-bodmas",
  "aissee-class-6-decimal-numbers",
  "aissee-class-6-prime-composite-factors-divisibility-rules",
  "aissee-class-6-roman-numerals-quick-win",
  "aissee-class-6-conversion-of-units-length-mass-time",
  "aissee-class-6-temperature-celsius-fahrenheit-questions",
  "sainik-school-geometry-basics-angles-and-lines",
  "aissee-class-6-complementary-supplementary-angles-solved",
  "aissee-class-6-clock-angle-questions",
  "aissee-class-6-perimeter-area-plane-figures",
  "aissee-class-6-volume-cubes-cuboids",
  "aissee-class-6-circle-radius-diameter-circumference",
  "aissee-class-6-mixed-numbers-accuracy-drills",
  "aissee-class-9-maths-200-marks-where-to-start",
  "sainik-class-9-rational-numbers-key-points",
  "aissee-class-9-linear-equations-word-problems",
  "aissee-class-9-exponents-powers-without-mistakes",
  "aissee-class-9-algebraic-identities-factorisation",
  "aissee-class-9-percentage-discount-compound-interest",
  "aissee-class-9-direct-and-inverse-proportion",
  "aissee-class-9-quadrilaterals-polygons-angle-sums",
  "aissee-class-9-mensuration-area-surface-area-volume",
  "aissee-class-9-data-handling-graphs-probability",
  "aissee-class-9-divisibility-rules-digit-puzzles",
  "aissee-class-9-solid-shapes-faces-edges-vertices",
  "aissee-vedic-maths-saves-time-maths-section",
  "sainik-multiply-by-11-99-101-one-line",
  "sainik-nikhilam-multiplication-for-aspirants",
  "aissee-fast-percentage-fraction-conversions",
  "aissee-mental-division-divisibility-checks",
  "aissee-digit-sum-check-before-you-bubble",
]);

// Squares and cubes: the Vedic square tool.
assign("/tools/vedic-square-calculator", [
  "aissee-class-9-squares-square-roots-vedic-methods",
  "aissee-class-9-cubes-cube-roots-in-seconds",
  "aissee-squares-ending-in-5-and-near-100",
]);

// The daily speed routine post: the speed round game.
assign("/games/speed-round", ["sainik-10-minute-daily-speed-routine-vedicmindai"]);

// Language section: a daily puzzle keeps reading sharp.
assign("/games/daily-puzzle", [
  "aissee-reading-comprehension-class-6-class-9",
  "sainik-synonyms-antonyms-30-day-word-list",
  "aissee-grammar-tenses-articles-prepositions",
  "aissee-class-9-spotting-errors-sentence-improvement",
  "aissee-idioms-phrases-one-word-substitution",
  "aissee-jumbled-sentences-paragraph-order",
  "aissee-class-6-choosing-paper-language",
  "sainik-english-vocabulary-15-minutes-a-day",
]);

// GK and social science: recall.
assign("/games/memory-match", [
  "aissee-class-6-gk-what-25-questions-cover",
  "sainik-indian-armed-forces-basics-for-aspirants",
  "aissee-class-6-gk-solar-system-space-facts",
  "aissee-class-6-gk-indian-states-capitals-rivers",
  "aissee-gk-national-symbols-festivals-monuments",
  "aissee-static-gk-sports-books-awards",
  "aissee-gk-famous-indians-freedom-fighters",
  "aissee-class-9-social-science-three-subjects",
  "aissee-class-9-constitution-parliament-judiciary",
  "aissee-class-9-modern-indian-history-freedom-struggle",
  "aissee-class-9-resources-agriculture-industries",
  "aissee-class-9-maps-diagrams-science-social-science",
]);

// Science.
assign("/vedic-science", [
  "aissee-class-6-gk-science-in-daily-life",
  "aissee-class-9-general-science-key-points",
  "aissee-class-9-force-pressure-friction",
  "aissee-class-9-light-sound-natural-phenomena",
  "aissee-class-9-cells-microorganisms-reproduction",
  "aissee-class-9-metals-coal-petroleum-combustion",
]);

// Habits, parents and life at a Sainik School.
assign("/life-skills", [
  "sainik-school-new-year-resolutions-that-help",
  "sainik-school-why-boarding-seat-means-for-your-child",
  "sainik-cadet-daily-fitness-habits",
  "sainik-school-discipline-habits-start-at-home",
  "sainik-school-vs-new-sainik-school-parents",
  "sainik-preparation-on-a-budget-free-mocks-first",
  "sainik-preparation-without-coaching-home-plan",
]);

// Search-led posts added Dec 31 (cut-off, free mock, schools, seats, age, after the exam).
assign("/tools/speed-math-test", [
  "sainik-school-cut-off-marks-for-selection",
  "aissee-2027-answer-key-how-to-challenge",
]);
assign("/games/brain-skills-check", [
  "aissee-2027-free-mock-test-class-6-class-9",
  "aissee-2027-age-limit-birth-date-table",
]);
assign("/life-skills", [
  "sainik-school-list-by-state-how-to-choose",
  "sainik-school-seats-reservation-home-state-quota",
  "aissee-2027-result-e-counselling-choice-filling",
  "sainik-school-medical-test-documents-after-allotment",
]);

/** The page a post points to, or null when the slug is not in the series map. */
export function vedicMindPathFor(englishSlug: string): VedicMindCrossLinkPath | null {
  return BY_SLUG[englishSlug] ?? null;
}

export interface VedicMindCrossLink {
  href: string;
  label: string;
  path: VedicMindCrossLinkPath;
}

/**
 * The "more on this" link for a Sainik post, in English or Hindi (regional
 * pages use the English label, like their banner). Null for any other post.
 */
export function vedicMindCrossLinkFor(englishSlug: string, lang: "en" | "hi"): VedicMindCrossLink | null {
  const path = vedicMindPathFor(englishSlug);
  if (!path) return null;
  const campaign = lang === "hi" ? "sainik_more_on_this_hi" : "sainik_more_on_this";
  return {
    path,
    href: `https://www.vedicmindai.in${path}?utm_source=vedicneev&utm_medium=blog&utm_campaign=${campaign}`,
    label: LABELS[path][lang],
  };
}

/** Problems with a post's cross-link, for the pre-publish check. */
export function crossLinkProblems(englishSlug: string): string[] {
  const path = vedicMindPathFor(englishSlug);
  if (!path) return ["no VedicMindAI 'more on this' link for this post"];
  if (!(VEDICMIND_CROSS_LINK_PATHS as readonly string[]).includes(path)) return [`cross-link page not allowed: ${path}`];
  return [];
}
