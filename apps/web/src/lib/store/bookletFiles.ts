/**
 * Paid files never reach the browser before payment.
 *
 * Two kinds of paid file exist:
 * - Booklet PDFs in apps/web/private/booklets, outside public/, so they
 *   can't be downloaded by guessing a URL. Their fileUrl reads
 *   "/booklets/<name>.pdf" (or a full URL ending that way).
 * - Files in Supabase Storage (the "study-notes" bucket): the ₹79 notes
 *   volumes, the complete notes, the question bank volumes and ZIPs, and the
 *   20-paper OMR book. Their fileUrl is a long-lived signed Storage URL, so
 *   it must never be shown to anyone who hasn't paid.
 *
 * For both, the library hands buyers /api/library/download/<productId>,
 * which checks the purchase before sending the file (a booklet) or a
 * short-lived signed link (a Storage file). Anything else, such as the free
 * OMR sample sheet in public/, is handed out as is.
 */
const BOOKLET_PATH = /\/booklets\/([A-Za-z0-9._-]+\.pdf)$/;
const STORAGE_OBJECT_PATH = /^\/storage\/v1\/object\/(?:sign|public|authenticated)\/([A-Za-z0-9._-]+)\/(.+)$/;

/** The PDF's file name if this fileUrl points at a private booklet, else null. */
export function privateBookletFileName(fileUrl: string | null | undefined): string | null {
  if (!fileUrl) return null;
  const path = fileUrl.split(/[?#]/)[0] ?? "";
  const match = BOOKLET_PATH.exec(path);
  return match ? match[1]! : null;
}

export interface StorageObjectRef {
  bucket: string;
  path: string;
}

/** The bucket and object path if this fileUrl is a Supabase Storage URL, else null. */
export function storageObjectFromUrl(fileUrl: string | null | undefined): StorageObjectRef | null {
  if (!fileUrl) return null;
  let url: URL;
  try {
    url = new URL(fileUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
  const match = STORAGE_OBJECT_PATH.exec(url.pathname);
  if (!match) return null;
  let path: string;
  try {
    path = decodeURIComponent(match[2]!);
  } catch {
    return null;
  }
  if (path.split("/").some((part) => part === "" || part === "." || part === "..")) return null;
  return { bucket: match[1]!, path };
}

/** True when this fileUrl is a paid file that only the download route may hand out. */
export function isLockedFile(fileUrl: string | null | undefined): boolean {
  return Boolean(privateBookletFileName(fileUrl) || storageObjectFromUrl(fileUrl));
}

/** What the browser should open for a product's file: the checked download route for paid files. */
export function buyerFileUrl(productId: string, fileUrl: string | null): string | null {
  if (!fileUrl) return null;
  return isLockedFile(fileUrl) ? `/api/library/download/${productId}` : fileUrl;
}

/** What the browser should open for a handwritten topic note: always the checked route. */
export function topicNoteFileUrl(noteId: string, language: "en" | "hi", fileUrl: string | null): string | null {
  if (!fileUrl) return null;
  return `/api/study-notes/${noteId}/pdf?lang=${language}`;
}
