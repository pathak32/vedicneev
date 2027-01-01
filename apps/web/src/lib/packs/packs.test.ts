import { createHmac } from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@vedicneev/auth", () => ({ createSupabaseAdminClient: () => null }));

import { COURSE_PACKS, formatUsd, getCoursePack, percentOff } from "./catalog";
import { checkCourseAccess, packIsReady, proofFromParams } from "./server";

describe("course catalog", () => {
  it("charges the prices Hitesh approved", () => {
    const prices = Object.fromEntries(COURSE_PACKS.map((p) => [p.slug, [p.priceCents, p.listPriceCents]]));
    expect(prices).toEqual({
      "vedic-maths-course": [1699, 3999],
      "reasoning-course": [1699, 3999],
      "aptitude-course": [1699, 3999],
      "all-three-courses": [3999, 9999],
    });
  });

  it("formats dollars and the discount", () => {
    expect(formatUsd(1699)).toBe("$16.99");
    expect(percentOff(getCoursePack("reasoning-course")!)).toBe(58);
    expect(percentOff(getCoursePack("all-three-courses")!)).toBe(60);
  });

  it("puts all six files in the bundle, with matching page counts", () => {
    const bundle = getCoursePack("all-three-courses")!;
    expect(bundle.files).toHaveLength(6);
    expect(new Set(bundle.files.map((f) => f.objectName)).size).toBe(6);
    const singles = COURSE_PACKS.filter((p) => p.slug !== "all-three-courses").flatMap((p) => p.files);
    expect(bundle.files).toEqual(singles);
  });

  it("is ready only when every file is uploaded", () => {
    const pack = getCoursePack("vedic-maths-course")!;
    expect(packIsReady(pack, null)).toBe(false);
    expect(packIsReady(pack, new Set(["vedic-maths-course.pdf"]))).toBe(false);
    expect(packIsReady(pack, new Set(["vedic-maths-course.pdf", "vedic-maths-course-answers.pdf"]))).toBe(true);
  });
});

describe("purchase proof", () => {
  const SECRET = "test_secret";
  const sign = (o: string, p: string) => createHmac("sha256", SECRET).update(`${o}|${p}`).digest("hex");

  beforeEach(() => {
    vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_key");
    vi.stubEnv("RAZORPAY_KEY_SECRET", SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("rejects links with missing or odd values", () => {
    expect(proofFromParams(() => null)).toBeNull();
    const bad: Record<string, string> = { o: "order_1", p: "pay_1", s: "abc/../x" };
    expect(proofFromParams((k) => bad[k])).toBeNull();
  });

  it("rejects a wrong signature without asking Razorpay", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const result = await checkCourseAccess({ orderId: "order_1", paymentId: "pay_1", signature: "00" });
    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("opens the course named in a paid order's notes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ status: "paid", currency: "USD", notes: { kind: "usd_course", pack: "aptitude-course" } }))
      )
    );
    const result = await checkCourseAccess({ orderId: "order_1", paymentId: "pay_1", signature: sign("order_1", "pay_1") });
    expect(result.ok && result.pack.slug).toBe("aptitude-course");
  });

  it("waits while the order isn't paid yet", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ status: "attempted", notes: { kind: "usd_course", pack: "aptitude-course" } })))
    );
    const result = await checkCourseAccess({ orderId: "order_1", paymentId: "pay_1", signature: sign("order_1", "pay_1") });
    expect(!result.ok && result.reason).toBe("pending");
  });

  it("refuses orders that aren't for a dollar course", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ status: "paid", notes: [] }))));
    const result = await checkCourseAccess({ orderId: "order_1", paymentId: "pay_1", signature: sign("order_1", "pay_1") });
    expect(!result.ok && result.reason).toBe("invalid");
  });
});
