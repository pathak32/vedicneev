import { afterEach, describe, expect, it, vi } from "vitest";
import { authDemoAllowed } from "./demoMode";
import { sendOtp, verifyOtp } from "./mockAuthProvider";

afterEach(() => vi.unstubAllEnvs());

describe("demo sign-in", () => {
  it("is off on the live site", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(authDemoAllowed()).toBe(false);
    expect((await sendOtp("9876543210")).success).toBe(false);
    expect((await verifyOtp("123456")).success).toBe(false);
  });
  it("still works in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect((await verifyOtp("123456")).success).toBe(true);
  });
});
