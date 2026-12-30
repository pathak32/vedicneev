/**
 * Whether the fake "demo" payment path may unlock anything.
 *
 * Before this existed, a request shaped like the demo checkout
 * (order_mock_ / pay_mock_ / "mock_signature") verified on the live site,
 * and an unsigned POST to /api/webhook/payment marked purchases PAID. So
 * anyone could get a paid plan or product free. Now the demo path only
 * works in local development (`next dev`), or when PAYMENTS_DEMO_MODE is
 * set to "true" on purpose (for example on a test deployment).
 *
 * Vercel builds (production and preview) run with NODE_ENV=production, so
 * the demo path is off there unless the flag is set.
 */
export function paymentsDemoAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.PAYMENTS_DEMO_MODE === "true";
}

/** Client-side twin of paymentsDemoAllowed(), for showing or hiding the demo button. */
export function paymentsDemoAllowedOnClient(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_PAYMENTS_DEMO_MODE === "true";
}
