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

/**
 * The share ask: parents who got the free Paper 1 are asked to pass it on
 * to other Sainik parents (WhatsApp groups, Facebook or Instagram status).
 * Nothing is promised in return, because a share can't be checked.
 */
export function sainikShareUrl(siteUrl: string): string {
  return `${siteUrl}${SAINIK_PAGE_PATH}?utm_source=share&utm_medium=parent`;
}

/** The ready-to-forward message, Hindi first, then English. */
export function sainikShareMessage(siteUrl: string): string {
  const url = sainikShareUrl(siteUrl);
  return [
    `सैनिक स्कूल (AISSEE 2027) की तैयारी कर रहे बच्चों के लिए मुफ़्त मॉक पेपर 1, उत्तर कुंजी के साथ। कक्षा 6 और 9। परीक्षा ${AISSEE_EXAM_LABEL} को है, उससे पहले एक बार ज़रूर करवाएँ:`,
    url,
    "",
    `Free Sainik School (AISSEE 2027) mock Paper 1 with answer key, for Class 6 and 9. The exam is on ${AISSEE_EXAM_LABEL}, so it's worth a try before then:`,
    url,
  ].join("\n");
}
