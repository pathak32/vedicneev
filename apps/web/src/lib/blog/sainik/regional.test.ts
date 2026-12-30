import { describe, expect, it } from "vitest";

import { hindiSlugFor } from "./constants";
import { REGIONAL_LANG_CODES, parseRegionalSlug, regionalSlugFor } from "./languages";
import { regionalPrePublishCheck } from "./regionalCheck";
import { publishRegionalBatch, type RegionalPublisherDb } from "./regionalPublisher";
import { SAINIK_QUEUE } from "./queue";
import { SAINIK_REGIONAL_QUEUE } from "./regionalQueue";

interface Row {
  slug: string;
  status: "DRAFT" | "PUBLISHED";
}

function fakeDb(rows: Row[]): RegionalPublisherDb {
  return {
    blogPost: {
      findMany: async ({ where }) => rows.filter((r) => where.slug.in.includes(r.slug)),
      create: async ({ data }) => {
        if (rows.some((r) => r.slug === data.slug)) throw new Error(`duplicate ${data.slug}`);
        rows.push({ slug: data.slug, status: data.status });
        return data;
      },
    },
  };
}

const englishBySlug = new Map(SAINIK_QUEUE.map((item) => [item.slug, item]));

describe("Sainik regional-language posts", () => {
  it("has the 10 priority posts in each of the 11 languages", () => {
    expect(SAINIK_REGIONAL_QUEUE).toHaveLength(110);
    for (const code of REGIONAL_LANG_CODES) {
      expect(SAINIK_REGIONAL_QUEUE.filter((item) => item.lang === code)).toHaveLength(10);
    }
  });

  it("every regional post matches a queued English post and passes the pre-publish check", () => {
    for (const item of SAINIK_REGIONAL_QUEUE) {
      const english = englishBySlug.get(item.slug);
      expect(english, `${item.lang} ${item.slug}`).toBeDefined();
      const result = regionalPrePublishCheck(item, item.lang, english!.en.content);
      expect(result.problems, `${item.lang} ${item.slug}`).toEqual([]);
    }
  });

  it("round-trips regional slugs and ignores other slugs", () => {
    expect(parseRegionalSlug(regionalSlugFor("some-post", "ur"))).toEqual({ englishSlug: "some-post", code: "ur" });
    expect(parseRegionalSlug("some-post")).toBeNull();
    expect(parseRegionalSlug(hindiSlugFor("some-post"))).toBeNull();
    expect(parseRegionalSlug("some-post-lang-xx")).toBeNull();
  });

  it("fails a post whose links differ from the English original", () => {
    const item = SAINIK_REGIONAL_QUEUE[0]!;
    const english = englishBySlug.get(item.slug)!;
    const broken = { ...item, content: item.content.replace("https://www.vedicneev.com/go/sainik-99", "https://example.com/pay") };
    expect(regionalPrePublishCheck(broken, item.lang, english.en.content).ok).toBe(false);
  });

  it("fails Hindi text in a non-Marathi post", () => {
    const item = SAINIK_REGIONAL_QUEUE.find((i) => i.lang === "bn")!;
    const english = englishBySlug.get(item.slug)!;
    const hindi = { ...item, content: `${item.content}\nयह हिंदी का एक लंबा वाक्य है जो यहाँ नहीं होना चाहिए।\n` };
    expect(regionalPrePublishCheck(hindi, "bn", english.en.content).ok).toBe(false);
  });

  it("waits for the English original, then publishes once and never again", async () => {
    const rows: Row[] = [];
    const db = fakeDb(rows);
    const first = await publishRegionalBatch(db, SAINIK_REGIONAL_QUEUE, SAINIK_QUEUE);
    expect(first.published).toHaveLength(0);
    expect(first.waitingForEnglish).toBe(110);

    const slug = SAINIK_REGIONAL_QUEUE[0]!.slug;
    rows.push({ slug, status: "PUBLISHED" });
    const second = await publishRegionalBatch(db, SAINIK_REGIONAL_QUEUE, SAINIK_QUEUE);
    expect(second.held).toEqual([]);
    expect(second.published.map((p) => p.lang).sort()).toEqual([...REGIONAL_LANG_CODES].sort());
    expect(second.published.every((p) => p.slug === slug)).toBe(true);

    const third = await publishRegionalBatch(db, SAINIK_REGIONAL_QUEUE, SAINIK_QUEUE);
    expect(third.published).toHaveLength(0);
  });

  it("does not publish over a row someone set back to draft", async () => {
    const slug = SAINIK_REGIONAL_QUEUE[0]!.slug;
    const rows: Row[] = [
      { slug, status: "PUBLISHED" },
      { slug: regionalSlugFor(slug, "ta"), status: "DRAFT" },
    ];
    const result = await publishRegionalBatch(fakeDb(rows), SAINIK_REGIONAL_QUEUE, SAINIK_QUEUE);
    expect(result.published.some((p) => p.lang === "ta")).toBe(false);
    expect(result.published).toHaveLength(10);
  });

  it("does not publish while the English original is only a draft", async () => {
    const slug = SAINIK_REGIONAL_QUEUE[0]!.slug;
    const result = await publishRegionalBatch(fakeDb([{ slug, status: "DRAFT" }]), SAINIK_REGIONAL_QUEUE, SAINIK_QUEUE);
    expect(result.published).toHaveLength(0);
  });
});
