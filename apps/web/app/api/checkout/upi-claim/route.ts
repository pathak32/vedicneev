import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";

import { UPI_REF_PREFIX, normalizeIndianMobile, normalizeUtr } from "@/lib/payments/upi";

// Records a buyer's UPI payment claim. Writes to the database, so never cache.
export const dynamic = "force-dynamic";

interface UpiClaimBody {
  purchaseIds?: string[];
  utr?: string;
  phone?: string;
}

/**
 * The buyer paid by UPI QR and typed the UTR shown in their UPI app.
 * This only records the claim: the purchases stay PENDING until an admin
 * matches the UTR against the bank statement and approves it on
 * /admin/payments. Nothing is unlocked here.
 *
 * The claim is stored as "upi:<UTR>" in Purchase.razorpayPaymentId (and the
 * buyer's phone in guestPhone when no account is linked), so this path
 * needs no database change.
 */
export async function POST(request: Request) {
  let body: UpiClaimBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const purchaseIds = body.purchaseIds?.filter((id): id is string => typeof id === "string" && id.length > 0);
  if (!purchaseIds || purchaseIds.length === 0 || purchaseIds.length > 5) {
    return NextResponse.json({ error: "purchaseIds must list the purchases from this checkout." }, { status: 400 });
  }

  const utr = normalizeUtr(body.utr ?? "");
  if (!utr) {
    return NextResponse.json({ error: "Please enter the 12-digit UTR / reference number from your UPI app." }, { status: 400 });
  }

  const phone = normalizeIndianMobile(body.phone ?? "");
  if (!phone) {
    return NextResponse.json({ error: "Please enter a valid 10-digit mobile number." }, { status: 400 });
  }

  const reference = `${UPI_REF_PREFIX}${utr}`;

  // One UTR pays for one checkout only.
  const reused = await prisma.purchase.findFirst({
    where: { razorpayPaymentId: reference, id: { notIn: purchaseIds } },
    select: { id: true },
  });
  if (reused) {
    return NextResponse.json({ error: "This UTR has already been used for another order." }, { status: 409 });
  }

  const purchases = await prisma.purchase.findMany({
    where: { id: { in: purchaseIds } },
    select: { id: true, status: true, razorpayOrderId: true, userId: true },
  });
  if (purchases.length !== purchaseIds.length) {
    return NextResponse.json({ error: "One or more purchases weren't found." }, { status: 404 });
  }
  // All rows must come from one checkout (same order id) and still be waiting.
  const orderIds = new Set(purchases.map((p) => p.razorpayOrderId));
  if (orderIds.size !== 1 || purchases.some((p) => p.status !== "PENDING")) {
    return NextResponse.json({ error: "This order can't take a UPI payment claim." }, { status: 409 });
  }

  const existingUser = await prisma.user.findUnique({ where: { phone }, select: { id: true } });

  await prisma.purchase.updateMany({
    where: { id: { in: purchaseIds }, status: "PENDING" },
    data: {
      razorpayPaymentId: reference,
      guestPhone: phone,
      ...(existingUser && purchases.every((p) => !p.userId) ? { userId: existingUser.id } : {}),
    },
  });

  return NextResponse.json({ success: true, status: "AWAITING_APPROVAL" });
}
