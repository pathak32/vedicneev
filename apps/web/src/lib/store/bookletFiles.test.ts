import { describe, expect, it } from "vitest";
import { buyerFileUrl, privateBookletFileName } from "./bookletFiles";

describe("booklet files", () => {
  it("spots private booklet paths", () => {
    expect(privateBookletFileName("/booklets/jnvst-class-6-question-bank-booklet.pdf")).toBe("jnvst-class-6-question-bank-booklet.pdf");
    expect(privateBookletFileName("https://vedicneev.com/booklets/a-b.pdf?x=1")).toBe("a-b.pdf");
    expect(privateBookletFileName("/booklets/../secret.pdf")).toBeNull();
    expect(privateBookletFileName("/omr-sample-sheet.svg")).toBeNull();
  });
  it("swaps the link for the checked download route", () => {
    expect(buyerFileUrl("p1", "/booklets/a.pdf")).toBe("/api/library/download/p1");
    expect(buyerFileUrl("p1", "/omr-sample-sheet.svg")).toBe("/omr-sample-sheet.svg");
    expect(buyerFileUrl("p1", null)).toBeNull();
  });
});
