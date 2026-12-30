/**
 * Paid booklet PDFs live in apps/web/private/booklets, outside public/, so
 * they can't be downloaded by guessing a URL. A product's fileUrl still
 * reads "/booklets/<name>.pdf" (or a full URL ending that way); the
 * library hands buyers /api/library/download/<productId> instead, which
 * checks the purchase before sending the file.
 */
const BOOKLET_PATH = /\/booklets\/([A-Za-z0-9._-]+\.pdf)$/;

/** The PDF's file name if this fileUrl points at a private booklet, else null. */
export function privateBookletFileName(fileUrl: string | null | undefined): string | null {
  if (!fileUrl) return null;
  const path = fileUrl.split(/[?#]/)[0] ?? "";
  const match = BOOKLET_PATH.exec(path);
  return match ? match[1]! : null;
}

/** What the browser should open for a product's file: the checked download route for private booklets. */
export function buyerFileUrl(productId: string, fileUrl: string | null): string | null {
  if (!fileUrl) return null;
  return privateBookletFileName(fileUrl) ? `/api/library/download/${productId}` : fileUrl;
}
