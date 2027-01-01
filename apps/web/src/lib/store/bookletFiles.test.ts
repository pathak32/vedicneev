import { describe, expect, it } from "vitest";
import { buyerFileUrl, isLockedFile, privateBookletFileName, storageObjectFromUrl, topicNoteFileUrl } from "./bookletFiles";

const SIGNED = "https://abcd1234.supabase.co/storage/v1/object/sign/study-notes/split/AISSEE%20Class%206%20Vol%201.pdf?token=eyJx";

describe("booklet files", () => {
  it("spots private booklet paths", () => {
    expect(privateBookletFileName("/booklets/jnvst-class-6-question-bank-booklet.pdf")).toBe("jnvst-class-6-question-bank-booklet.pdf");
    expect(privateBookletFileName("https://vedicneev.com/booklets/a-b.pdf?x=1")).toBe("a-b.pdf");
    expect(privateBookletFileName("/booklets/../secret.pdf")).toBeNull();
    expect(privateBookletFileName("/omr-sample-sheet.svg")).toBeNull();
  });
  it("spots Supabase Storage files", () => {
    expect(storageObjectFromUrl(SIGNED)).toEqual({ bucket: "study-notes", path: "split/AISSEE Class 6 Vol 1.pdf" });
    expect(storageObjectFromUrl("https://abcd1234.supabase.co/storage/v1/object/public/study-notes/qb/a.zip")).toEqual({ bucket: "study-notes", path: "qb/a.zip" });
    expect(storageObjectFromUrl("https://evil.example.com/storage/v1/object/sign/study-notes/a.pdf")).toBeNull();
    expect(storageObjectFromUrl("https://abcd1234.supabase.co/storage/v1/object/sign/study-notes/../x.pdf")).toBeNull();
    expect(storageObjectFromUrl("/omr-sample-sheet.svg")).toBeNull();
    expect(storageObjectFromUrl(null)).toBeNull();
  });
  it("locks booklets and Storage files, not public files", () => {
    expect(isLockedFile("/booklets/a.pdf")).toBe(true);
    expect(isLockedFile(SIGNED)).toBe(true);
    expect(isLockedFile("/omr-sample-sheet.svg")).toBe(false);
    expect(isLockedFile("/free/sainik-school-class6-free-paper-1.pdf")).toBe(false);
  });
  it("swaps the link for the checked download route", () => {
    expect(buyerFileUrl("p1", "/booklets/a.pdf")).toBe("/api/library/download/p1");
    expect(buyerFileUrl("p1", SIGNED)).toBe("/api/library/download/p1");
    expect(buyerFileUrl("p1", "/omr-sample-sheet.svg")).toBe("/omr-sample-sheet.svg");
    expect(buyerFileUrl("p1", null)).toBeNull();
  });
  it("sends topic notes through their checked route", () => {
    expect(topicNoteFileUrl("n1", "hi", SIGNED)).toBe("/api/study-notes/n1/pdf?lang=hi");
    expect(topicNoteFileUrl("n1", "en", null)).toBeNull();
  });
});
