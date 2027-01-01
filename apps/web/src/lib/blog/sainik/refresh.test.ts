import { describe, expect, it } from "vitest";

import { hindiSlugFor } from "./constants";
import { SAINIK_QUEUE } from "./queue";
import { SAINIK_LIVE_REFRESH, postFingerprint, refreshSainikLivePosts, type RefreshDb } from "./refresh";

interface Row {
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  title: string;
  excerpt: string;
  content: string;
}

function fakeDb(rows: Row[]): RefreshDb {
  return {
    blogPost: {
      findMany: async ({ where }) => rows.filter((r) => where.slug.in.includes(r.slug)).map((r) => ({ ...r })),
      update: async ({ where, data }) => {
        const row = rows.find((r) => r.slug === where.slug);
        if (!row) throw new Error(`no row ${where.slug}`);
        Object.assign(row, data);
        return row;
      },
    },
  };
}

const OLD = { title: "Old title", excerpt: "Old excerpt", content: "Old body" };
const first = SAINIK_QUEUE.find((item) => item.order === 1)!;

describe("refresh of live Sainik posts", () => {
  it("lists the ten posts that went live on 31 Dec 2026 and 1 Jan 2027, in English and Hindi", () => {
    const live = SAINIK_QUEUE.filter((item) => item.order <= 10).flatMap((item) => [item.slug, hindiSlugFor(item.slug)]);
    expect(Object.keys(SAINIK_LIVE_REFRESH).sort()).toEqual(live.sort());
  });

  it("updates a listed post that still holds its first version, once", async () => {
    const list = { [first.slug]: postFingerprint(OLD) };
    const rows: Row[] = [{ slug: first.slug, status: "PUBLISHED", ...OLD }];
    const db = fakeDb(rows);
    const run1 = await refreshSainikLivePosts(db, SAINIK_QUEUE, list);
    expect(run1.updated).toEqual([first.slug]);
    expect(rows[0]!.title).toBe(first.en.title);
    expect(rows[0]!.content).toBe(first.en.content);
    const run2 = await refreshSainikLivePosts(db, SAINIK_QUEUE, list);
    expect(run2).toEqual({ updated: [], skipped: [] });
  });

  it("leaves a post edited by hand, a held post and an unlisted post alone", async () => {
    const hiSlug = hindiSlugFor(first.slug);
    const list = { [first.slug]: postFingerprint(OLD), [hiSlug]: postFingerprint(OLD) };
    const rows: Row[] = [
      { slug: first.slug, status: "PUBLISHED", ...OLD, content: "Edited by hand" },
      { slug: hiSlug, status: "DRAFT", ...OLD },
      { slug: SAINIK_QUEUE[1]!.slug, status: "PUBLISHED", ...OLD },
    ];
    const result = await refreshSainikLivePosts(fakeDb(rows), SAINIK_QUEUE, list);
    expect(result.updated).toEqual([]);
    expect(result.skipped.map((s) => s.slug).sort()).toEqual([first.slug, hiSlug].sort());
    expect(rows[0]!.content).toBe("Edited by hand");
    expect(rows[2]!.title).toBe("Old title");
  });

  it("holds a new version that fails the pre-publish check", async () => {
    const list = { [first.slug]: postFingerprint(OLD) };
    const queue = structuredClone(SAINIK_QUEUE);
    queue.find((item) => item.order === 1)!.en.content = "too short";
    const rows: Row[] = [{ slug: first.slug, status: "PUBLISHED", ...OLD }];
    const result = await refreshSainikLivePosts(fakeDb(rows), queue, list);
    expect(result.updated).toEqual([]);
    expect(result.skipped[0]!.reason).toMatch(/failed the pre-publish check/);
    expect(rows[0]!.title).toBe("Old title");
  });
});
