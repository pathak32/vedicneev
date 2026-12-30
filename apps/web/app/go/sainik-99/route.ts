import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";

import { SAINIK_PACK_PRODUCT_ID, SAINIK_PAGE_PATH } from "@/lib/marketing/sainikCampaign";

/**
 * Short, stable link for the ₹99 Sainik School Class 6 mock pack (Papers 2
 * to 5). Every Sainik blog, caption and DM links here, so the checkout URL
 * can change without editing 228 posts. Sends the reader straight to the
 * pack's checkout while it is on sale, and to the Sainik School 2027 page
 * (free Paper 1 and the pack) if the product is missing or switched off, so
 * the link never lands on a 404.
 *
 * Query params (utm_*, promo) are passed through.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const incoming = new URL(request.url);
  let path = SAINIK_PAGE_PATH;
  try {
    const product = await prisma.product.findUnique({
      where: { id: SAINIK_PACK_PRODUCT_ID },
      select: { isActive: true },
    });
    if (product?.isActive) path = `/buy/${SAINIK_PACK_PRODUCT_ID}`;
  } catch (error) {
    console.error("[go/sainik-99] product lookup failed, sending to the Sainik page", error);
  }
  const target = new URL(path, incoming.origin);
  incoming.searchParams.forEach((value, key) => target.searchParams.set(key, value));
  return NextResponse.redirect(target, 307);
}
