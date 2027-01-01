"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@vedicneev/ui";

import { loadRazorpayCheckoutScript } from "@/lib/payments/loadRazorpayCheckout";
import { paymentsDemoAllowedOnClient } from "@/lib/payments/demoMode";

interface OrderResponse {
  mock: boolean;
  orderId: string;
  amount: number;
  currency: "USD";
  keyId: string | null;
  title: string;
  error?: string;
}

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

/** Opens Razorpay for a dollar course, then sends the buyer to their download page. */
export function PackBuyButton({ slug, label }: { slug: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function goToDownloads(r: RazorpaySuccess) {
    const q = new URLSearchParams({ o: r.razorpay_order_id, p: r.razorpay_payment_id, s: r.razorpay_signature });
    router.push(`/packs/download?${q.toString()}`);
  }

  async function handleBuy() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/packs/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = (await res.json()) as OrderResponse;
      if (!res.ok) throw new Error(data.error ?? "Could not start checkout.");

      if (data.mock) {
        if (!paymentsDemoAllowedOnClient()) throw new Error("Payments aren't set up on this site.");
        goToDownloads({
          razorpay_order_id: data.orderId,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          razorpay_signature: "mock_signature",
        });
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) throw new Error("Could not load the payment window. Please try again.");
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        order_id: data.orderId,
        name: "VedicMind AI",
        description: data.title,
        theme: { color: "#f97316" },
        handler: (response: RazorpaySuccess) => goToDownloads(response),
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2">
      <Button size="lg" onClick={() => void handleBuy()} disabled={busy}>
        {busy ? "Opening secure payment…" : label}
      </Button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
