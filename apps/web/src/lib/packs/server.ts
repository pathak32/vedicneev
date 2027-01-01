import { randomBytes } from "crypto";
import { createSupabaseAdminClient } from "@vedicneev/auth";

import { paymentsDemoAllowed } from "@/lib/payments/demoMode";
import { verifyRazorpayPayment } from "@/lib/payments/razorpayServer";

import { COURSE_PDF_BUCKET, COURSE_PDF_FOLDER, getCoursePack, type CoursePack } from "./catalog";

/**
 * Server-only: import this from route handlers and server components, never
 * from a "use client" file (it uses the Razorpay secret and the
 * service-role Supabase client).
 *
 * Dollar course purchases keep no database rows. Each Razorpay order carries
 * the course slug in its notes; the buyer's proof of purchase is Razorpay's
 * own order id + payment id + signature, which only the paying browser
 * receives. Every download re-checks that signature and asks Razorpay
 * whether the order is paid, so a link works for the buyer for good and a
 * made-up link never does.
 */

function razorpayCredentials(): { keyId: string; keySecret: string } | null {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  return keyId && keySecret ? { keyId, keySecret } : null;
}

function authHeader(c: { keyId: string; keySecret: string }): string {
  return `Basic ${Buffer.from(`${c.keyId}:${c.keySecret}`).toString("base64")}`;
}

const MOCK_PREFIX = "order_mock_";

export interface UsdOrder {
  mock: boolean;
  orderId: string;
  amount: number;
  currency: "USD";
  keyId: string | null;
}

export async function createUsdOrder(pack: CoursePack): Promise<UsdOrder> {
  const credentials = razorpayCredentials();
  if (!credentials) {
    if (!paymentsDemoAllowed()) throw new Error("Payments aren't set up on this site.");
    return {
      mock: true,
      orderId: `${MOCK_PREFIX}${pack.slug.replace(/-/g, "_")}__${randomBytes(6).toString("hex")}`,
      amount: pack.priceCents,
      currency: "USD",
      keyId: null,
    };
  }

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: authHeader(credentials) },
    body: JSON.stringify({
      amount: pack.priceCents,
      currency: "USD",
      receipt: `course_${Date.now()}`,
      notes: { kind: "usd_course", pack: pack.slug },
    }),
  });
  if (!response.ok) {
    throw new Error(`Razorpay order creation failed (${response.status}): ${await response.text()}`);
  }
  const order = (await response.json()) as { id: string; amount: number };
  return { mock: false, orderId: order.id, amount: order.amount, currency: "USD", keyId: credentials.keyId };
}

export interface PurchaseProof {
  orderId: string;
  paymentId: string;
  signature: string;
}

export type AccessResult =
  | { ok: true; pack: CoursePack }
  | { ok: false; reason: "invalid" | "pending" | "unavailable"; message: string };

/** Reads the o/p/s query values a download link carries. */
export function proofFromParams(get: (key: string) => string | null | undefined): PurchaseProof | null {
  const orderId = get("o");
  const paymentId = get("p");
  const signature = get("s");
  if (!orderId || !paymentId || !signature) return null;
  if (![orderId, paymentId, signature].every((v) => /^[A-Za-z0-9_]{1,128}$/.test(v))) return null;
  return { orderId, paymentId, signature };
}

/** Which course a paid order bought, or why it can't be opened. */
export async function checkCourseAccess(proof: PurchaseProof): Promise<AccessResult> {
  const verification = verifyRazorpayPayment(proof);
  if (!verification.verified) {
    return { ok: false, reason: "invalid", message: "This download link isn't valid. Please use the link from your purchase." };
  }

  if (verification.mock) {
    const slug = proof.orderId.slice(MOCK_PREFIX.length).split("__")[0]?.replace(/_/g, "-") ?? "";
    const pack = getCoursePack(slug);
    return pack ? { ok: true, pack } : { ok: false, reason: "invalid", message: "Unknown course." };
  }

  const credentials = razorpayCredentials();
  if (!credentials) {
    return { ok: false, reason: "unavailable", message: "Downloads aren't set up yet. Please try again later." };
  }

  const response = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(proof.orderId)}`, {
    headers: { Authorization: authHeader(credentials) },
    cache: "no-store",
  });
  if (!response.ok) {
    return { ok: false, reason: "unavailable", message: "We couldn't check your payment just now. Please refresh in a minute." };
  }
  const order = (await response.json()) as {
    status?: string;
    currency?: string;
    amount?: number;
    notes?: Record<string, string> | unknown[];
  };
  const notes = order.notes && !Array.isArray(order.notes) ? order.notes : {};
  const pack = notes.kind === "usd_course" && notes.pack ? getCoursePack(notes.pack) : null;
  if (!pack) {
    return { ok: false, reason: "invalid", message: "This payment isn't for one of our PDF courses." };
  }
  if (order.status !== "paid") {
    return {
      ok: false,
      reason: "pending",
      message: "Your payment is still being confirmed. Please refresh this page in a minute.",
    };
  }
  return { ok: true, pack };
}

/** Names of the course PDFs already uploaded to Storage, or null if Storage can't be read. */
export async function uploadedCourseFiles(): Promise<Set<string> | null> {
  const admin = createSupabaseAdminClient();
  if (!admin) return null;
  const { data, error } = await admin.storage.from(COURSE_PDF_BUCKET).list(COURSE_PDF_FOLDER, { limit: 100 });
  if (error || !data) return null;
  return new Set(data.map((f) => f.name));
}

/** True when every file of the course is in Storage, so it can be sold. */
export function packIsReady(pack: CoursePack, uploaded: Set<string> | null): boolean {
  if (!uploaded) return false;
  return pack.files.every((f) => uploaded.has(f.objectName));
}
