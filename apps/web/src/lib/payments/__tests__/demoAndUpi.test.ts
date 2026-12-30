import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyRazorpayPayment, verifyRazorpayWebhookSignature } from "@/lib/payments/razorpayServer";
import { buildUpiPayLink, normalizeIndianMobile, normalizeUtr } from "@/lib/payments/upi";

const mock = { orderId: "order_mock_abc", paymentId: "pay_mock_x", signature: "mock_signature" };
afterEach(() => vi.unstubAllEnvs());

describe("demo payments", () => {
  it("live site rejects the demo payload and unsigned webhook", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(verifyRazorpayPayment(mock).verified).toBe(false);
    expect(verifyRazorpayWebhookSignature("{}", null).verified).toBe(false);
  });
  it("still works in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(verifyRazorpayPayment(mock).verified).toBe(true);
  });
  it("demo flag turns it back on", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYMENTS_DEMO_MODE", "true");
    expect(verifyRazorpayPayment(mock).verified).toBe(true);
  });
  it("live keys set: demo payload still rejected", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RAZORPAY_KEY_ID", "rzp_live_x");
    vi.stubEnv("RAZORPAY_KEY_SECRET", "secret");
    expect(verifyRazorpayPayment(mock).verified).toBe(false);
  });
});
describe("upi helpers", () => {
  it("builds a upi link", () => {
    expect(buildUpiPayLink(99, "Vedic Neev Sainik")).toBe("upi://pay?pa=8573000191%40upi&pn=Vedic+Neev&am=99.00&cu=INR&tn=Vedic+Neev+Sainik");
  });
  it("normalizes", () => {
    expect(normalizeUtr(" 4123 5678 9012 ")).toBe("412356789012");
    expect(normalizeUtr("12")).toBeNull();
    expect(normalizeIndianMobile("+91 98765 43210")).toBe("9876543210");
    expect(normalizeIndianMobile("12345")).toBeNull();
  });
});
