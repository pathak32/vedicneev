import { describe, expect, it } from "vitest";

import { SAINIK_BLOG_CATEGORY_EN, hindiSlugFor } from "./constants";
import { publishSainikBatch, startOfIndiaDay, type PublisherDb } from "./publisher";
import { SAINIK_QUEUE } from "./queue";

interface Row {
  slug: string;
  category: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: Date | null;
}

function fakeDb(rows: Row[]): PublisherDb {
  return {
    blogPost: {
      count: async ({ where }) =>
        rows.filter((r) => r.category === where.category && r.status === where.status && r.publishedAt && r.publishedAt >= where.publishedAt.gte).length,
      findMany: async ({ where }) => rows.filter((r) => where.slug.in.includes(r.slug)).map((r) => ({ slug: r.slug, status: r.status })),
      create: async ({ data }) => {
        if (rows.some((r) => r.slug === data.slug)) throw new Error(`duplicate ${data.slug}`);
        rows.push({ slug: data.slug, category: data.category, status: data.status, publishedAt: data.publishedAt });
        return data;
      },
    },
  };
}

describe("Sainik blog autopilot", () => {
  it("starts the India day at 18:30 UTC", () => {
    expect(startOfIndiaDay(new Date("2026-12-31T19:00:00Z")).toISOString()).toBe("2026-12-31T18:30:00.000Z");
  });

  it("publishes nothing before 7 AM IST, then 5 pairs, then nothing more that day", async () => {
    const rows: Row[] = [];
    const db = fakeDb(rows);
    expect((await publishSainikBatch(db, SAINIK_QUEUE, new Date("2026-12-31T00:30:00Z"))).skipped).toBe("before-publish-hour");
    const first = await publishSainikBatch(db, SAINIK_QUEUE, new Date("2026-12-31T01:40:00Z"));
    expect(first.published.map((p) => p.order)).toEqual([1, 2, 3, 4, 5]);
    expect(rows).toHaveLength(10);
    expect(rows.map((r) => r.slug)).toContain(hindiSlugFor(SAINIK_QUEUE[0]!.slug));
    expect((await publishSainikBatch(db, SAINIK_QUEUE, new Date("2026-12-31T05:40:00Z"))).skipped).toBe("daily-quota-met");
    const nextDay = await publishSainikBatch(db, SAINIK_QUEUE, new Date("2027-01-01T02:40:00Z"));
    expect(nextDay.published.map((p) => p.order)).toEqual([6, 7, 8, 9, 10]);
  });

  it("skips a post a person holds and a post that fails the check", async () => {
    const rows: Row[] = [{ slug: SAINIK_QUEUE[1]!.slug, category: SAINIK_BLOG_CATEGORY_EN, status: "DRAFT", publishedAt: null }];
    const queue = structuredClone(SAINIK_QUEUE);
    queue[2]!.hi.content = queue[2]!.hi.content.replaceAll("सपना हकीकत", "");
    const result = await publishSainikBatch(fakeDb(rows), queue, new Date("2026-12-31T03:00:00Z"));
    expect(result.published.map((p) => p.order)).toEqual([1, 4, 5, 6, 7]);
    expect(result.held.map((h) => h.order).sort((a, b) => a - b)).toEqual([2, 3]);
  });

  it("keeps a post with publishFrom waiting until that India day", async () => {
    const queue = structuredClone(SAINIK_QUEUE).slice(0, 7);
    queue[0]!.publishFrom = "2027-01-31";
    const rows: Row[] = [];
    const db = fakeDb(rows);
    const early = await publishSainikBatch(db, queue, new Date("2026-12-31T03:00:00Z"));
    expect(early.published.map((p) => p.order)).toEqual([2, 3, 4, 5, 6]);
    expect(early.remainingInQueue).toBe(2);
    const nextDay = await publishSainikBatch(db, queue, new Date("2027-01-01T03:00:00Z"));
    expect(nextDay.published.map((p) => p.order)).toEqual([7]);
    expect((await publishSainikBatch(db, queue, new Date("2027-01-02T03:00:00Z"))).skipped).toBe("nothing-due-yet");
    const onTheDay = await publishSainikBatch(db, queue, new Date("2027-01-31T02:00:00Z"));
    expect(onTheDay.published.map((p) => p.order)).toEqual([1]);
  });
});
