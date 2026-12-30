/**
 * UPI QR backup for the storefront: the buyer pays to Vedic Neev's UPI ID
 * from any UPI app, then types the 12-digit UTR (UPI reference number).
 * The purchase stays PENDING until an admin checks the money arrived and
 * approves it on /admin/payments. Nothing unlocks automatically on this path.
 *
 * NEXT_PUBLIC_UPI_ID / NEXT_PUBLIC_UPI_PAYEE_NAME override the defaults.
 */
export const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID || "8573000191@upi";
export const UPI_PAYEE_NAME = process.env.NEXT_PUBLIC_UPI_PAYEE_NAME || "Vedic Neev";

/** Prefix stored in Purchase.razorpayPaymentId for a UPI claim, so no database change is needed. */
export const UPI_REF_PREFIX = "upi:";

/** A standard upi://pay link. Every UPI app (GPay, PhonePe, Paytm, BHIM) reads it, from a QR or a tap. */
export function buildUpiPayLink(amountInr: number, note: string): string {
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_PAYEE_NAME,
    am: amountInr.toFixed(2),
    cu: "INR",
    tn: note.slice(0, 60),
  });
  return `upi://pay?${params.toString()}`;
}

/** UTRs are 12 digits on most apps; allow 10 to 22 letters/digits to cover every bank's format. */
export function normalizeUtr(raw: string): string | null {
  const utr = raw.replace(/\s+/g, "").toUpperCase();
  return /^[A-Z0-9]{10,22}$/.test(utr) ? utr : null;
}

export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
