/**
 * Demo sign-in (the fixed code 123456 from mockAuthProvider.ts, and the
 * server routes that trust a phone number sent by the browser) is only
 * allowed in local development, or when AUTH_DEMO_MODE=true is set on
 * purpose. On the live site (NODE_ENV=production, which includes Vercel
 * previews) it is off, so nobody can sign in as someone else by typing
 * 123456. Real sign-in needs the Supabase keys plus WhatsApp credentials.
 */
export function authDemoAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.AUTH_DEMO_MODE === "true";
}

/** Same check for browser code, which can only read NEXT_PUBLIC_* values. */
export function authDemoAllowedOnClient(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_AUTH_DEMO_MODE === "true";
}

export const SIGN_IN_NOT_READY_MESSAGE =
  "Sign-in is being set up and will open soon. You can still buy by UPI with your mobile number.";
