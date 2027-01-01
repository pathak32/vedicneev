/**
 * Extra limits on a promo code that the promo_codes table has no columns
 * for: when it stops working, and which products it applies to. Kept in
 * code (not new DB columns) so adding a limit needs no database change.
 *
 * A code with no entry here behaves exactly as before: valid on any
 * product while its row is active. To add a limited code (for example
 * one per video), create its row with scripts/create-promo-code.mts and
 * add an entry below.
 *
 * Checked on the server by /api/promo/validate (the preview shown in the
 * checkout) and by /api/checkout (the real order amount), so the browser
 * can never apply a code past its end or to another product.
 */
export interface PromoRule {
  /** ISO time with offset; the code stops working after this moment. */
  endsAt?: string;
  /** Only these product ids (the primary product of the order) may use it. */
  productIds?: string[];
}

export const PROMO_RULES: Record<string, PromoRule> = {
  // New Year offer agreed with Hitesh on Dec 31, 2026: Sainik mock pack
  // ₹99 -> ₹79 (FIXED ₹20 off). On Jan 1, 2027 he extended it to Sunday,
  // so it now runs until the end of 3 January 2027, IST.
  NEWYEAR: {
    endsAt: "2027-01-03T23:59:59+05:30",
    productIds: ["sainik-mock-pack-class6"],
  },
};

export type PromoRuleCheck = { ok: true } | { ok: false; error: string };

export function checkPromoRules(code: string, productId: string | undefined, now: Date = new Date()): PromoRuleCheck {
  const rule = PROMO_RULES[code.trim().toUpperCase()];
  if (!rule) return { ok: true };

  if (rule.endsAt && now.getTime() > new Date(rule.endsAt).getTime()) {
    return { ok: false, error: "यह कोड अब समाप्त हो चुका है। This code has expired." };
  }
  if (rule.productIds && (!productId || !rule.productIds.includes(productId))) {
    return { ok: false, error: "यह कोड इस प्रोडक्ट पर लागू नहीं है। This code doesn't apply to this product." };
  }
  return { ok: true };
}
