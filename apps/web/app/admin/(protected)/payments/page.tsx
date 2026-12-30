import { prisma } from "@vedicneev/db";

import { AdminUpiPaymentsManager, type UpiClaimRow } from "@/components/admin/AdminUpiPaymentsManager";
import { UPI_ID, UPI_REF_PREFIX } from "@/lib/payments/upi";

export const dynamic = "force-dynamic";

function productTitle(title: unknown): string {
  if (title && typeof title === "object" && "en" in title && typeof (title as { en: unknown }).en === "string") {
    return (title as { en: string }).en;
  }
  return "Product";
}

/** UPI QR payments waiting for a manual check, plus the last 50 decided ones. */
export default async function AdminPaymentsPage() {
  const rows = await prisma.purchase.findMany({
    where: { razorpayPaymentId: { startsWith: UPI_REF_PREFIX } },
    orderBy: { updatedAt: "desc" },
    take: 300,
    include: { product: { select: { title: true } }, user: { select: { phone: true } } },
  });

  // One checkout (order id) can hold a product plus an add-on: show it as one claim.
  const byOrder = new Map<string, UpiClaimRow>();
  for (const row of rows) {
    const key = row.razorpayOrderId ?? row.id;
    const existing = byOrder.get(key);
    if (existing) {
      existing.items.push(productTitle(row.product.title));
      existing.amountInr += row.amountPaid;
      continue;
    }
    byOrder.set(key, {
      orderId: key,
      utr: (row.razorpayPaymentId ?? "").slice(UPI_REF_PREFIX.length),
      phone: row.guestPhone ?? row.user?.phone ?? "",
      items: [productTitle(row.product.title)],
      amountInr: row.amountPaid,
      status: row.status,
      submittedAt: row.updatedAt.toISOString(),
    });
  }
  const claims = Array.from(byOrder.values());
  const waiting = claims.filter((c) => c.status === "PENDING");
  const decided = claims.filter((c) => c.status !== "PENDING").slice(0, 50);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-16">
      <div>
        <h1 className="text-2xl font-bold text-foreground">UPI Payments</h1>
        <p className="text-sm text-muted-foreground">
          Buyers who paid by QR to {UPI_ID}. Match the UTR and amount in your bank or UPI app, then approve to unlock.
          Razorpay payments unlock by themselves and don&apos;t show here.
        </p>
      </div>
      <AdminUpiPaymentsManager waiting={waiting} decided={decided} />
    </div>
  );
}
