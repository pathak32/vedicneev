/**
 * The AISSEE 2027 Class 6 paper languages beyond English and Hindi (NTA
 * AISSEE-2027 Information Bulletin, section 4.5.2; Class 9 is English only),
 * in the order the series serves them. A regional post is an ordinary
 * BlogPost row whose slug is "<english slug>-lang-<code>", served at
 * /<code>/blog/<english slug>. Kept free of imports so it can be unit tested.
 */
export const REGIONAL_LANGUAGES = {
  bn: { name: "বাংলা", english: "Bengali", locale: "bn-IN", dir: "ltr" },
  mr: { name: "मराठी", english: "Marathi", locale: "mr-IN", dir: "ltr" },
  te: { name: "తెలుగు", english: "Telugu", locale: "te-IN", dir: "ltr" },
  ta: { name: "தமிழ்", english: "Tamil", locale: "ta-IN", dir: "ltr" },
  gu: { name: "ગુજરાતી", english: "Gujarati", locale: "gu-IN", dir: "ltr" },
  ur: { name: "اردو", english: "Urdu", locale: "ur-IN", dir: "rtl" },
  kn: { name: "ಕನ್ನಡ", english: "Kannada", locale: "kn-IN", dir: "ltr" },
  or: { name: "ଓଡ଼ିଆ", english: "Odia", locale: "or-IN", dir: "ltr" },
  ml: { name: "മലയാളം", english: "Malayalam", locale: "ml-IN", dir: "ltr" },
  pa: { name: "ਪੰਜਾਬੀ", english: "Punjabi", locale: "pa-IN", dir: "ltr" },
  as: { name: "অসমীয়া", english: "Assamese", locale: "as-IN", dir: "ltr" },
} as const;

export type RegionalLang = keyof typeof REGIONAL_LANGUAGES;

export const REGIONAL_LANG_CODES = Object.keys(REGIONAL_LANGUAGES) as RegionalLang[];

export function isRegionalLang(code: string): code is RegionalLang {
  return Object.prototype.hasOwnProperty.call(REGIONAL_LANGUAGES, code);
}

export function regionalSlugFor(englishSlug: string, code: RegionalLang): string {
  return `${englishSlug}-lang-${code}`;
}

/** The English slug and language of a regional row's slug, or null for any other slug. */
export function parseRegionalSlug(slug: string): { englishSlug: string; code: RegionalLang } | null {
  const match = /^(.+)-lang-([a-z]{2})$/.exec(slug);
  if (!match || !isRegionalLang(match[2]!)) return null;
  return { englishSlug: match[1]!, code: match[2] };
}

/** Every regional slug suffix, for keeping regional rows out of English lists. */
export const REGIONAL_SLUG_SUFFIXES = REGIONAL_LANG_CODES.map((code) => `-lang-${code}`);

/** The series category each language's rows carry (the Sainik banner and countdown show for these). */
export const REGIONAL_SAINIK_CATEGORIES: Record<RegionalLang, string> = {
  bn: "সৈনিক স্কুল 2027: নববর্ষ সিরিজ",
  mr: "सैनिक स्कूल 2027: नववर्ष मालिका",
  te: "సైనిక్ స్కూల్ 2027: నూతన సంవత్సర సిరీస్",
  ta: "சைனிக் பள்ளி 2027: புத்தாண்டுத் தொடர்",
  gu: "સૈનિક સ્કૂલ 2027: નવા વર્ષની શ્રેણી",
  ur: "سینک اسکول 2027: نئے سال کی سیریز",
  kn: "ಸೈನಿಕ ಶಾಲೆ 2027: ಹೊಸ ವರ್ಷದ ಸರಣಿ",
  or: "ସୈନିକ ସ୍କୁଲ 2027: ନୂଆ ବର୍ଷ ଧାରାବାହିକ",
  ml: "സൈനിക് സ്കൂൾ 2027: പുതുവത്സര പരമ്പര",
  pa: "ਸੈਨਿਕ ਸਕੂਲ 2027: ਨਵੇਂ ਸਾਲ ਦੀ ਲੜੀ",
  as: "সৈনিক স্কুল 2027: নতুন বছৰৰ শৃংখলা",
};

export const REGIONAL_SAINIK_CATEGORY_SET = new Set<string>(Object.values(REGIONAL_SAINIK_CATEGORIES));
