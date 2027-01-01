import { describe, expect, it } from "vitest";

import { checkPromoRules } from "./promoRules";

const PACK = "sainik-mock-pack-class6";

describe("checkPromoRules", () => {
  it("lets NEWYEAR through on the Sainik pack before the end", () => {
    expect(checkPromoRules("NEWYEAR", PACK, new Date("2026-12-31T10:00:00+05:30"))).toEqual({ ok: true });
    expect(checkPromoRules("newyear", PACK, new Date("2027-01-02T23:59:00+05:30"))).toEqual({ ok: true });
  });

  it("rejects NEWYEAR after 2 Jan 2027 23:59:59 IST", () => {
    expect(checkPromoRules("NEWYEAR", PACK, new Date("2027-01-03T00:00:00+05:30")).ok).toBe(false);
  });

  it("rejects NEWYEAR on another product or with no product", () => {
    expect(checkPromoRules("NEWYEAR", "some-other-book", new Date("2026-12-31T10:00:00+05:30")).ok).toBe(false);
    expect(checkPromoRules("NEWYEAR", undefined, new Date("2026-12-31T10:00:00+05:30")).ok).toBe(false);
  });

  it("leaves codes without a rule unchanged", () => {
    expect(checkPromoRules("UPSSVIDEO1", "anything", new Date("2030-01-01T00:00:00Z"))).toEqual({ ok: true });
  });
});
