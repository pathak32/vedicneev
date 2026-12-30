"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@vedicneev/ui";
import { applyPromoDiscount, type PromoDiscountType } from "@vedicneev/engine";
import { AlertTriangle, CheckCircle2, Loader2, Phone, ShieldCheck, Tag } from "lucide-react";

import { loadRazorpayCheckoutScript } from "@/lib/payments/loadRazorpayCheckout";
import type { StoreProduct } from "@/lib/store/types";
import { paymentsDemoAllowedOnClient } from "@/lib/payments/demoMode";
import { GuestContactForm } from "./GuestContactForm";
import { UpiPaymentPanel } from "./UpiPaymentPanel";

type Step = "form" | "creating-order" | "awaiting-payment" | "upi" | "polling" | "success" | "error";

interface AppliedPromo {
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  influencerName: string;
}

export interface StoreCheckoutDialogProps {
  primaryProduct: StoreProduct;
  /** The 1-click order-bump offer (the OMR Kit) — omitted when the primary product IS the OMR Kit. */
  bumpProduct?: StoreProduct;
  /** Omitted for a guest checkout — the purchase starts with no identity at all, and StoreCheckoutDialog collects contact info itself after payment succeeds (see the "success" step below). */
  parentPhone?: string;
  /** Pre-fills and auto-validates the promo field on mount — used by /buy/[productId]'s `?promo=` deep link so a video-specific code applies without the viewer typing anything. Invalid/expired codes just surface the same promoError a manual entry would, never block checkout. */
  initialPromoCode?: string;
  /** True when this site requires a signed-in buyer (Supabase auth on) and the visitor isn't signed in. Pay then sends them to /login with a return path to this page instead of calling /api/checkout, which would only answer 401 "Not authenticated." */
  signInRequired?: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

export function StoreCheckoutDialog({ primaryProduct, bumpProduct, parentPhone, initialPromoCode, signInRequired, onCancel, onSuccess }: StoreCheckoutDialogProps) {
  const [step, setStep] = useState<Step>("form");
  const [redirectingToSignIn, setRedirectingToSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [includeBump, setIncludeBump] = useState(false);
  const [promoInput, setPromoInput] = useState(initialPromoCode ?? "");
  const [promoError, setPromoError] = useState<string | null>(null);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [order, setOrder] = useState<{ orderId: string; amount: number; currency: string; keyId: string | null; mock: boolean } | null>(null);
  const [purchaseIds, setPurchaseIds] = useState<string[]>([]);
  const [guestContactSaved, setGuestContactSaved] = useState(false);

  const primaryFinalPrice = applyPromoDiscount(
    primaryProduct.sellingPrice,
    appliedPromo ? { discountType: appliedPromo.discountType, discountValue: appliedPromo.discountValue } : null
  );
  const totalPrice = primaryFinalPrice + (includeBump && bumpProduct ? bumpProduct.sellingPrice : 0);

  // Auto-validates a deep-link promo code once on mount — passed explicitly
  // rather than read back from promoInput state, which wouldn't be settled
  // yet on the same render that set it.
  useEffect(() => {
    if (initialPromoCode) void handleApplyPromo(initialPromoCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleApplyPromo(codeOverride?: string) {
    const code = (codeOverride ?? promoInput).trim();
    if (!code) return;
    setValidatingPromo(true);
    setPromoError(null);
    try {
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, productId: primaryProduct.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) throw new Error(data.error ?? "This promo code isn't valid.");
      setAppliedPromo({
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        influencerName: data.influencerName,
      });
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err instanceof Error ? err.message : "This promo code isn't valid.");
    } finally {
      setValidatingPromo(false);
    }
  }

  const pollRef = useRef<(purchaseIds: string[]) => Promise<void>>();
  pollRef.current = async (ids: string[]) => {
    setStep("polling");
    for (let attempt = 0; attempt < 20; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      try {
        const res = await fetch(`/api/checkout/status?purchaseIds=${ids.join(",")}`);
        const data = await res.json();
        if (data.status === "PAID") {
          setStep("success");
          onSuccess();
          return;
        }
        if (data.status === "FAILED") {
          setError("The payment failed. Please try again.");
          setStep("error");
          return;
        }
      } catch {
        // transient — keep polling
      }
    }
    setError("We couldn't confirm your payment yet — this can happen if the confirmation is just running late.");
    setStep("error");
  };

  // Fires the instant Razorpay gives its own checkout `handler` on a
  // successful payment — verifies directly (same HMAC check the working
  // Subscription flow already uses) instead of only ever waiting on the
  // async webhook, which is exactly what can go missing (e.g. a
  // misconfigured merchant domain) and leave a real, paid-for purchase
  // stuck PENDING with nothing to ever flip it. Falls back to the poll
  // loop only if this direct check itself fails.
  async function handlePaymentSuccess(
    response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
    ids: string[]
  ) {
    setStep("polling");
    try {
      const res = await fetch("/api/checkout/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...response, purchaseIds: ids }),
      });
      const data = await res.json();
      if (res.ok && data.verified) {
        setStep("success");
        onSuccess();
        return;
      }
    } catch {
      // fall through to polling below
    }
    void pollRef.current?.(ids);
  }

  // Sends a signed-out buyer to the existing phone/OTP sign-in, with this
  // exact page (and any applied promo code) as the return path, so they
  // come straight back to this checkout. /login validates `next` itself
  // (resolveSafeNext) and skips onboarding for a /buy/ return.
  function goToSignIn() {
    setRedirectingToSignIn(true);
    const here = new URL(window.location.href);
    if (appliedPromo) here.searchParams.set("promo", appliedPromo.code);
    window.location.assign(`/login?next=${encodeURIComponent(here.pathname + here.search)}`);
  }

  // "razorpay" opens the gateway (or the demo screen in development);
  // "upi" goes straight to the QR backup. With no live Razorpay keys on the
  // live site, the gateway choice also falls back to the QR.
  async function handlePay(method: "razorpay" | "upi" = "razorpay") {
    if (signInRequired) {
      goToSignIn();
      return;
    }
    setStep("creating-order");
    setError(null);
    try {
      const productIds = [primaryProduct.id, ...(includeBump && bumpProduct ? [bumpProduct.id] : [])];
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds, promoCode: appliedPromo?.code, phone: parentPhone }),
      });
      const data = await res.json();
      // The session can expire between page load and this press — treat a
      // 401 the same as a signed-out visitor rather than showing the raw
      // "Not authenticated." error.
      if (res.status === 401) {
        goToSignIn();
        return;
      }
      if (!res.ok) throw new Error(data.error ?? "Could not start checkout.");

      setOrder(data);
      setPurchaseIds(data.purchaseIds);
      if (method === "upi" || (data.mock && !paymentsDemoAllowedOnClient())) {
        setStep("upi");
        return;
      }
      setStep("awaiting-payment");

      if (!data.mock) {
        const loaded = await loadRazorpayCheckoutScript();
        if (!loaded || !window.Razorpay) {
          setError("Could not load the payment gateway. Please try again.");
          setStep("error");
          return;
        }
        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          order_id: data.orderId,
          name: "Vedic Neev",
          description: primaryProduct.title,
          // No `method` option: Razorpay shows every method activated on the
          // account (UPI, cards, net banking, wallets). Passing only
          // { upi: true } here limited the modal to UPI.
          handler: (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
            void handlePaymentSuccess(response, data.purchaseIds),
          modal: { ondismiss: () => setStep("form") },
        });
        rzp.open();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setStep("error");
    }
  }

  function handleSimulatePayment() {
    if (!order) return;
    void fetch("/api/webhook/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "payment.captured",
        payload: { payment: { entity: { id: `pay_mock_${Math.random().toString(36).slice(2)}`, order_id: order.orderId } } },
      }),
    }).then(() => pollRef.current?.(purchaseIds));
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            {primaryProduct.title}
          </DialogTitle>
          <DialogDescription>
            <span className="mr-1.5 text-muted-foreground line-through">
              ₹{primaryProduct.displayPrice.toLocaleString("en-IN")}
            </span>
            <span className="font-semibold text-foreground">₹{primaryFinalPrice.toLocaleString("en-IN")}</span>
          </DialogDescription>
        </DialogHeader>

        {step === "form" ? (
          <div className="flex flex-col gap-3">
            {bumpProduct ? (
              <label className="flex items-start gap-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 p-3 text-sm">
                <input
                  type="checkbox"
                  checked={includeBump}
                  onChange={(e) => setIncludeBump(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span>
                  <span className="font-semibold text-foreground">
                    Add the {bumpProduct.title} for just ₹{bumpProduct.sellingPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="block text-xs text-muted-foreground">One-click add-on — MRP ₹{bumpProduct.displayPrice.toLocaleString("en-IN")}.</span>
                </span>
              </label>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="promo-code" className="text-sm font-medium text-foreground">
                Have a promo code?
              </label>
              <div className="flex gap-2">
                <input
                  id="promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code, if you have one"
                  className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm uppercase"
                />
                <Button type="button" variant="outline" size="sm" onClick={() => handleApplyPromo()} disabled={validatingPromo || !promoInput.trim()}>
                  {validatingPromo ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
                </Button>
              </div>
              {appliedPromo ? (
                <p className="flex items-center gap-1 text-xs text-emerald-600">
                  <Tag className="h-3 w-3" />
                  {appliedPromo.discountType === "PERCENTAGE" ? `${appliedPromo.discountValue}% off` : `₹${appliedPromo.discountValue} off`}{" "}
                  applied — code by {appliedPromo.influencerName}
                </p>
              ) : null}
              {promoError ? <p className="text-xs text-destructive">{promoError}</p> : null}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="font-medium text-foreground">Total</span>
              <span className="text-lg font-bold text-foreground">₹{totalPrice.toLocaleString("en-IN")}</span>
            </div>

            {signInRequired ? (
              <>
                <div className="flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    <span className="block font-medium text-foreground">ख़रीदने के लिए अपने फ़ोन नंबर से साइन इन करें।</span>
                    <span className="block text-muted-foreground">
                      Sign in with your phone number to buy. You&apos;ll come straight back here to pay.
                    </span>
                  </span>
                </div>
                <Button type="button" size="lg" onClick={goToSignIn} disabled={redirectingToSignIn}>
                  {redirectingToSignIn ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  साइन इन करें · Sign in to pay ₹{totalPrice.toLocaleString("en-IN")}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" size="lg" onClick={() => handlePay("razorpay")}>
                  Pay ₹{totalPrice.toLocaleString("en-IN")} by UPI, card or net banking
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => handlePay("upi")}>
                  Payment not working? Scan a UPI QR instead
                </Button>
              </>
            )}
          </div>
        ) : null}

        {step === "creating-order" || step === "polling" ? (
          <div className="flex flex-col items-center gap-3 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            {step === "creating-order"
              ? redirectingToSignIn
                ? "साइन इन पर ले जा रहे हैं… Taking you to sign in…"
                : "Setting up checkout…"
              : "Confirming your payment…"}
          </div>
        ) : null}

        {step === "awaiting-payment" && order?.mock ? (
          <div className="flex flex-col gap-3">
            <div className="rounded-lg border border-dashed border-primary/50 bg-primary/5 p-3 text-sm">
              <p className="font-semibold text-foreground">Demo checkout</p>
              <p className="text-muted-foreground">
                No payment gateway is connected yet — this simulates a successful Razorpay payment. No real charge
                will be made.
              </p>
            </div>
            <Button type="button" size="lg" onClick={handleSimulatePayment}>
              Simulate Successful Payment
            </Button>
            <Button type="button" variant="outline" onClick={() => setStep("form")}>
              Back
            </Button>
          </div>
        ) : null}

        {step === "upi" && order ? (
          <UpiPaymentPanel
            amountInr={order.amount / 100}
            purchaseIds={purchaseIds}
            productTitle={primaryProduct.title}
            defaultPhone={parentPhone}
            onBack={() => setStep("form")}
          />
        ) : null}

        {step === "awaiting-payment" && order && !order.mock ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Complete your payment in the Razorpay window.</p>
        ) : null}

        {step === "success" ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            <p className="font-semibold text-foreground">Purchase complete!</p>
            {!parentPhone && !guestContactSaved ? (
              <GuestContactForm purchaseIds={purchaseIds} onDone={() => setGuestContactSaved(true)} />
            ) : (
              <Button asChild size="lg">
                <Link href="/dashboard/library">Go to My Library</Link>
              </Button>
            )}
          </div>
        ) : null}

        {step === "error" ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
            {purchaseIds.length > 0 ? (
              <Button type="button" onClick={() => void pollRef.current?.(purchaseIds)}>
                Check Payment Status
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={onCancel}>
              Close
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
