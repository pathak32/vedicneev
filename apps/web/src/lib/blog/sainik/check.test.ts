import { describe, expect, it } from "vitest";

import { prePublishCheck } from "./check";
import { SAINIK_BLOG_CATEGORY_EN, SAINIK_BLOG_CATEGORY_HI, hindiSlugFor } from "./constants";
import { SAINIK_QUEUE } from "./queue";

describe("Sainik blog pre-publish check", () => {
  it("passes every queued English and Hindi post", () => {
    const failures = SAINIK_QUEUE.flatMap((item) => {
      const en = prePublishCheck({ ...item.en, slug: item.slug, category: SAINIK_BLOG_CATEGORY_EN }, "en");
      const hi = prePublishCheck({ ...item.hi, slug: hindiSlugFor(item.slug), category: SAINIK_BLOG_CATEGORY_HI }, "hi");
      return [...en.problems.map((p) => `${item.order} en: ${p}`), ...hi.problems.map((p) => `${item.order} hi: ${p}`)];
    });
    expect(failures).toEqual([]);
    expect(SAINIK_QUEUE).toHaveLength(122);
  });

  it("holds a post with an outside link or Romanized Hindi", () => {
    const item = SAINIK_QUEUE[0]!;
    const result = prePublishCheck(
      {
        ...item.hi,
        content: `${item.hi.content}\naur [click](https://example.com/offer)`,
        slug: hindiSlugFor(item.slug),
        category: SAINIK_BLOG_CATEGORY_HI,
      },
      "hi"
    );
    expect(result.ok).toBe(false);
    expect(result.problems.join(" ")).toMatch(/link not allowed/);
    expect(result.problems.join(" ")).toMatch(/Romanized Hindi/);
  });

  it("holds a Class 6 post missing its ₹99 pack links", () => {
    const item = SAINIK_QUEUE.find((q) => q.en.content.includes("aissee-class-6"))!;
    const content = item.en.content.split("https://www.vedicneev.com/go/sainik-99").join("https://www.vedicneev.com/store");
    const result = prePublishCheck({ ...item.en, content, slug: item.slug, category: SAINIK_BLOG_CATEGORY_EN }, "en");
    expect(result.problems.join(" ")).toMatch(/₹99 pack/);
  });
});
