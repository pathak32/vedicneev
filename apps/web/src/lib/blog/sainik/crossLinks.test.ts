import { describe, expect, it } from "vitest";

import { prePublishCheck } from "./check";
import { SAINIK_BLOG_CATEGORY_EN } from "./constants";
import { VEDICMIND_CROSS_LINK_PATHS, crossLinkProblems, vedicMindCrossLinkFor, vedicMindPathFor } from "./crossLinks";
import { SAINIK_QUEUE } from "./queue";
import { SAINIK_REGIONAL_QUEUE } from "./regionalQueue";

describe("Sainik 'more on this' links to VedicMindAI", () => {
  it("gives every queued post an allowed VedicMindAI page", () => {
    const missing = SAINIK_QUEUE.filter((item) => crossLinkProblems(item.slug).length > 0).map((item) => item.slug);
    expect(missing).toEqual([]);
    for (const item of SAINIK_QUEUE) {
      expect(VEDICMIND_CROSS_LINK_PATHS).toContain(vedicMindPathFor(item.slug));
    }
  });

  it("covers every regional version through its English slug", () => {
    expect(SAINIK_REGIONAL_QUEUE.filter((item) => vedicMindPathFor(item.slug) === null)).toEqual([]);
  });

  it("builds a tracked https link to vedicmindai.in with a label in each language", () => {
    const en = vedicMindCrossLinkFor("aissee-class-6-lcm-hcf-without-long-lists", "en")!;
    expect(en.href).toBe(
      "https://www.vedicmindai.in/tools/speed-math-test?utm_source=vedicneev&utm_medium=blog&utm_campaign=sainik_more_on_this"
    );
    expect(en.label).toMatch(/VedicMindAI/);
    const hi = vedicMindCrossLinkFor("aissee-class-6-lcm-hcf-without-long-lists", "hi")!;
    expect(hi.href).toMatch(/utm_campaign=sainik_more_on_this_hi$/);
    expect(hi.label).toMatch(/[\u0900-\u097F]/);
    expect(vedicMindCrossLinkFor("jnvst-arithmetic-percentage-pyq-walkthrough", "en")).toBeNull();
  });

  it("holds a post that has no cross-link", () => {
    const item = SAINIK_QUEUE[0]!;
    const result = prePublishCheck({ ...item.en, slug: "aissee-unmapped-new-post", category: SAINIK_BLOG_CATEGORY_EN }, "en");
    expect(result.ok).toBe(false);
    expect(result.problems.join(" ")).toMatch(/more on this/);
  });
});
