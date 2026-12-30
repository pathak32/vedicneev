/**
 * Shared facts for the Sainik School (AISSEE 2027) New Year campaign: the
 * landing page, the homepage banner and the WhatsApp "SAINIK" auto-reply all
 * read from here, so the date, the pack's product id and the free paper links
 * never drift apart.
 */

/** AISSEE 2027 exam day, Sunday 31 January 2027, 2 PM IST. */
export const AISSEE_EXAM_AT = "2027-01-31T14:00:00+05:30";
export const AISSEE_EXAM_LABEL = "31 January 2027";

/** Landing page path. Every DM, video, blog and banner links here. */
export const SAINIK_PAGE_PATH = "/sainik-school-2027";

/** Product id created by apps/web/scripts/add-sainik-mock-pack.mts (Class 6 Mock Papers 2-5, ₹99). */
export const SAINIK_PACK_PRODUCT_ID = "sainik-mock-pack-class6";
export const SAINIK_PACK_PRICE = 99;
export const SAINIK_PACK_MRP = 299;
export const SAINIK_PACK_FILE_URL = "/booklets/sainik-mock-pack-class6-papers-2-5.pdf";

/** Free Paper 1 PDFs, public on purpose (the hook of the funnel). */
export const FREE_PAPER_1 = {
  class6: "/free/sainik-school-class6-free-paper-1.pdf",
  class9: "/free/sainik-school-class9-free-paper-1.pdf",
} as const;

/** Whole days left until exam day, counted in India time. Never negative. */
export function daysUntilAissee(now: Date = new Date()): number {
  const ms = new Date(AISSEE_EXAM_AT).getTime() - now.getTime();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}
