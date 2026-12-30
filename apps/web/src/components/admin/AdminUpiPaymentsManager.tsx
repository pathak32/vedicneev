"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@vedicneev/ui";
import { Loader2 } from "lucide-react";

export interface UpiClaimRow {
  orderId: string;
  utr: string;
  phone: string;
  items: string[];
  amountInr: number;
  status: "PENDING" | "PAID" | "FAILED";
  submittedAt: string;
}

function when(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
}

export function AdminUpiPaymentsManager({ waiting, decided }: { waiting: UpiClaimRow[]; decided: UpiClaimRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(orderId: string, action: "approve" | "reject") {
    if (action === "reject" && !window.confirm("Reject this payment? The buyer won't get the product.")) return;
    setBusy(orderId + action);
    setError(null);
    try {
      const res = await fetch(`/api/admin/upi-payments/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-foreground">Waiting for you ({waiting.length})</h2>
        {waiting.length === 0 ? <p className="text-sm text-muted-foreground">No UPI payments waiting.</p> : null}
        {waiting.map((c) => (
          <div key={c.orderId} className="flex flex-col gap-2 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm">
              <p className="text-lg font-bold text-foreground">₹{c.amountInr.toLocaleString("en-IN")}</p>
              <p className="text-foreground">
                UTR <span className="font-mono">{c.utr}</span>
              </p>
              <p className="text-muted-foreground">
                {c.items.join(" + ")} · {c.phone || "no phone"} · {when(c.submittedAt)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button type="button" onClick={() => decide(c.orderId, "approve")} disabled={busy !== null}>
                {busy === c.orderId + "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Approve"}
              </Button>
              <Button type="button" variant="outline" onClick={() => decide(c.orderId, "reject")} disabled={busy !== null}>
                Reject
              </Button>
            </div>
          </div>
        ))}
      </section>

      {decided.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold text-foreground">Recently decided</h2>
          {decided.map((c) => (
            <p key={c.orderId} className="text-sm text-muted-foreground">
              {c.status === "PAID" ? "Approved" : "Rejected"} · ₹{c.amountInr.toLocaleString("en-IN")} · UTR{" "}
              <span className="font-mono">{c.utr}</span> · {c.phone} · {c.items.join(" + ")}
            </p>
          ))}
        </section>
      ) : null}
    </div>
  );
}
