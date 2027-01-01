/**
 * Keywords a parent can send to the Vedic Neev WhatsApp number. The first
 * match wins, in this order, so "RMS paper" stays an RMS message.
 */
export const WHATSAPP_KEYWORD_PATTERNS: ReadonlyArray<readonly [string, RegExp]> = [
  ["RMS", /\bRMS\b/i],
  ["SAINIK", /\bSAINIK\b/i],
  // "PAPER" (or "पेपर") is the word videos and posts ask parents to send for the free Paper 1.
  ["PAPER", /\bPAPERS?\b|(?:^|[\s,.!?])पेपर(?=$|[\s,.!?])/i],
  ["SAMPLE", /\bSAMPLE\b/i],
];

/** Keywords that get the free Sainik Paper 1 and the next step back. */
export const SAINIK_REPLY_KEYWORDS: ReadonlySet<string> = new Set(["SAINIK", "PAPER"]);

export function matchedKeyword(body: string): string | null {
  for (const [keyword, pattern] of WHATSAPP_KEYWORD_PATTERNS) {
    if (pattern.test(body)) return keyword;
  }
  return null;
}

/** Class 9 if the parent mentions it ("PAPER 9", "class 9", "IX"); Class 6 otherwise. */
export function sainikClassFromText(body: string): "6" | "9" {
  return /\b(9|ix|nine|class\s*9|कक्षा\s*9|९)\b/i.test(body) ? "9" : "6";
}
