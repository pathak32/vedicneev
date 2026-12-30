import { describe, expect, it } from "vitest";

import { isValidCommit, isValidImagePath, isValidVideoPath } from "./dailyVideo";

describe("isValidVideoPath", () => {
  it("accepts an mp4 under daily-videos/", () => {
    expect(isValidVideoPath("daily-videos/2026-12-27/vedic-maths.mp4")).toBe(true);
  });
  it("rejects other folders, other file types and path tricks", () => {
    expect(isValidVideoPath("apps/web/secret.mp4")).toBe(false);
    expect(isValidVideoPath("daily-videos/a.mov")).toBe(false);
    expect(isValidVideoPath("daily-videos/../x.mp4")).toBe(false);
    expect(isValidVideoPath("daily-videos/a b.mp4")).toBe(false);
    expect(isValidVideoPath(undefined)).toBe(false);
  });
});

describe("isValidCommit", () => {
  it("accepts only a full lowercase SHA", () => {
    expect(isValidCommit("72a5ab1".padEnd(40, "0"))).toBe(true);
    expect(isValidCommit("72a5ab1")).toBe(false);
    expect(isValidCommit("main")).toBe(false);
  });
});

describe("isValidImagePath", () => {
  it("accepts a jpg under daily-videos/", () => {
    expect(isValidImagePath("daily-videos/2027-01-01/blog-tip-001-hi.jpg")).toBe(true);
  });
  it("rejects other folders, other file types and path tricks", () => {
    expect(isValidImagePath("apps/web/a.jpg")).toBe(false);
    expect(isValidImagePath("daily-videos/a.png")).toBe(false);
    expect(isValidImagePath("daily-videos/../a.jpg")).toBe(false);
    expect(isValidImagePath(null)).toBe(false);
  });
});
