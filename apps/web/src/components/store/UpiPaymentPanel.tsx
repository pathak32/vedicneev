"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@vedicneev/ui";
import { CheckCircle2, Copy, Loader2, Smartphone } from "lucide-react";

import { UPI_ID, buildUpiPayLink, normalizeIndianMobile, normalizeUtr } from "@/lib/payments/upi";

export interface UpiPaymentPanelProps {
  amountInr: number;
  purchaseIds: string[];
  productTitle: string;
  /** Pre-fills the mobile number when the buyer is already signed in. */
  defaultPhone?: string;
  onBack: () => void;
}

/**
 * Pay-by-UPI backup: shows a QR for the exact amount, the UPI ID to copy,
 * and an "Open UPI app" link for phones. After paying, the buyer types the
 * UTR and their mobile number. The order then waits for a manual check on
 * /admin/payments, so the panel says plainly that unlocking isn't instant.
 */
export function UpiPaymentPanel({ amountInr, purchaseIds, productTitle, defaultPhone, onBack }: UpiPaymentPanelProps) {
  const payLink = buildUpiPayLink(amountInr, `Vedic Neev ${productTitle}`);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [utr, setUtr] = useState("");
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(payLink, { width: 240, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => !cancelled && setQrDataUrl(url))
      .catch(() => !cancelled && setQrDataUrl(null));
    return () => {
      cancelled = true;
    };
  }, [payLink]);

  async function copyUpiId() {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: the ID is still on screen to copy by hand
    }
  }

  async function handleSubmit() {
    setError(null);
    if (!normalizeUtr(utr)) {
      setError("Please enter the 12-digit UTR / reference number from your UPI app.");
      return;
    }
    if (!normalizeIndianMobile(phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/upi-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseIds, utr, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save your payment details.");
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your payment details.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        <p className="font-semibold text-foreground">Payment details received</p>
        <p className="text-sm text-muted-foreground">
          We check every UPI payment by hand and unlock it within a few hours (9 AM to 9 PM). Sign in with{" "}
          <span className="font-medium text-foreground">{normalizeIndianMobile(phone)}</span> to find it in My Library.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-center">
        <p className="text-sm font-medium text-foreground">Scan with any UPI app to pay</p>
        <p className="text-2xl font-bold text-foreground">₹{amountInr.toLocaleString("en-IN")}</p>
        {qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qrDataUrl} alt={`UPI QR code to pay ₹${amountInr} to ${UPI_ID}`} width={200} height={200} className="rounded bg-white p-1" />
        ) : (
          <div className="flex h-[200px] w-[200px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        <button type="button" onClick={copyUpiId} className="flex items-center gap-1.5 text-sm text-foreground">
          <span className="font-mono">{UPI_ID}</span>
          <Copy className="h-3.5 w-3.5" />
          <span className="text-xs text-muted-foreground">{copied ? "Copied" : "Copy"}</span>
        </button>
        <a href={payLink} className="flex items-center gap-1.5 text-sm font-medium text-primary underline sm:hidden">
          <Smartphone className="h-4 w-4" />
          Open UPI app on this phone
        </a>
      </div>

      <p className="text-xs text-muted-foreground">
        After paying, enter the UTR (12-digit reference number) shown in your UPI app&apos;s payment details.
      </p>
      <input
        type="text"
        inputMode="numeric"
        value={utr}
        onChange={(e) => setUtr(e.target.value)}
        placeholder="UTR / reference number"
        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        aria-label="UTR or UPI reference number"
      />
      <input
        type="tel"
        inputMode="numeric"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="Your 10-digit mobile number"
        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        aria-label="Mobile number"
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <Button type="button" size="lg" onClick={handleSubmit} disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "I've paid, submit"}
      </Button>
      <Button type="button" variant="outline" onClick={onBack}>
        Back
      </Button>
    </div>
  );
}
