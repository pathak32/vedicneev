import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";

import { getAuthenticatedAdmin } from "@/lib/admin/user";
import { UPI_REF_PREFIX } from "@/lib/payments/upi";

export const dynamic = "force-dynamic";

interface ActionBody {
  action?: "approve" | "reject";
}

/**
 * Approve or reject one UPI claim (every purchase row of one checkout).
 * Approve: marks the rows PAID, counts the promo code once, and links the
 * rows to an account for the buyer's phone (creating one if needed) so the
 * product shows in My Library when they sign in with that number.
 * Reject: marks the rows FAILED.
 */
export async function POST(request: Request, { params }: { params: { orderId: string } }) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  let body: ActionBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (body.action !== "approve" && body.action !== "reject") {
    return NextResponse.json({ error: "action must be approve or reject." }, { status: 400 });
  }

  const orderId = decodeURIComponent(params.orderId);
  const purchases = await prisma.purchase.findMany({
    where: { razorpayOrderId: orderId, status: "PENDING", razorpayPaymentId: { startsWith: UPI_REF_PREFIX } },
  });
  if (purchases.length === 0) {
    return NextResponse.json({ error: "No waiting UPI claim for this order." }, { status: 404 });
  }

  if (body.action === "reject") {
    await prisma.purchase.updateMany({ where: { id: { in: purchases.map((p) => p.id) } }, data: { status: "FAILED" } });
    return NextResponse.json({ success: true, status: "FAILED" });
  }

  const phone = purchases.find((p) => p.guestPhone)?.guestPhone ?? null;
  let userId = purchases.find((p) => p.userId)?.userId ?? null;
  if (!userId && phone) {
    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone, role: "PARENT" },
    });
    userId = user.id;
  }

  await prisma.$transaction(
    purchases.flatMap((purchase) => [
      prisma.purchase.update({
        where: { id: purchase.id },
        data: { status: "PAID", ...(userId && !purchase.userId ? { userId } : {}) },
      }),
      ...(purchase.promoCodeId
        ? [prisma.promoCode.update({ where: { id: purchase.promoCodeId }, data: { usageCount: { increment: 1 } } })]
        : []),
    ])
  );

  return NextResponse.json({ success: true, status: "PAID" });
}
