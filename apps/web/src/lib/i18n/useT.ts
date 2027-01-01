import { useLanguageStore } from "@/lib/hooks/useLanguageStore";
import { AISSEE_FOCUS_ON } from "@/lib/marketing/examFocus";
import { DICTIONARY, type DictionaryKey } from "./dictionary";

/**
 * AISSEE focus month: site copy that named JNVST / RMS reads Sainik-only.
 * Languages without an entry here fall back to the English override.
 * Turning the focus off (NEXT_PUBLIC_AISSEE_FOCUS=off) restores DICTIONARY.
 */
const AISSEE_FOCUS_TEXT: Partial<Record<DictionaryKey, { en: string; hi?: string }>> = {
  footerMission: {
    en: "Focused preparation for the All India Sainik School Entrance Exam (AISSEE 2027, 31 January), with multi-lingual support and Vedic mathematics acceleration.",
    hi: "ऑल इंडिया सैनिक स्कूल प्रवेश परीक्षा (AISSEE 2027, 31 जनवरी) की पूरी तैयारी, बहुभाषी सहायता और वैदिक गणित की तेज़ी के साथ।",
  },
  feature6Desc: {
    en: "Every question, explanation, and diagnostic renders in English or Hindi, switchable mid-test, matching how the AISSEE paper is actually set.",
    hi: "हर प्रश्न, स्पष्टीकरण, और निदान अंग्रेज़ी या हिंदी में दिखाया जाता है, टेस्ट के बीच में भी बदला जा सकता है — ठीक वैसे जैसे AISSEE का पेपर वास्तव में सेट किया जाता है।",
  },
  faqANegativeMarking: {
    en: "No — the AISSEE Class 6 and Class 9 papers have no negative marking, so neither do Vedic Neev's mock tests built to that pattern.",
    hi: "नहीं — AISSEE कक्षा 6 और कक्षा 9 के पेपर में नकारात्मक अंकन नहीं होता, इसलिए उसी पैटर्न पर बने वेदिक नींव के मॉक टेस्ट में भी नहीं है।",
  },
};

/**
 * `const t = useT(); t("navLearn")` — reads the same global language store
 * the hero section and header switcher already write to, so a language
 * choice anywhere on the site applies everywhere this hook is used. Falls
 * back to English on a missing translation rather than rendering blank.
 */
export function useT() {
  const languageCode = useLanguageStore((s) => s.languageCode);
  return (key: DictionaryKey) => {
    const focus = AISSEE_FOCUS_ON ? AISSEE_FOCUS_TEXT[key] : undefined;
    if (focus) return (languageCode === "hi" ? focus.hi : undefined) ?? focus.en;
    return DICTIONARY[key][languageCode] ?? DICTIONARY[key].en;
  };
}
