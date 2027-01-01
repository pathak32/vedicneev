import { readFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";
import { isSupabaseAuthConfigured } from "@vedicneev/auth";

import { getAuthenticatedAdmin } from "@/lib/admin/user";
import { authDemoAllowed, SIGN_IN_NOT_READY_MESSAGE } from "@/lib/auth/demoMode";
import { getAuthenticatedUser } from "@/lib/auth/getAuthenticatedUser";
import { privateBookletFileName, storageObjectFromUrl } from "@/lib/store/bookletFiles";
import { redirectToSignedStorageFile } from "@/lib/store/signedFileRedirect";

// Sends a paid file only to someone who bought it (or an admin): a booklet
// PDF straight from private/booklets, or a two-minute signed link to a file
// in Supabase Storage (notes, question bank, the 20-paper OMR book).
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BOOKLET_DIR = path.join(process.cwd(), "private", "booklets");

export async function GET(_request: Request, { params }: { params: { productId: string } }) {
  const product = await prisma.product.findUnique({
    where: { id: params.productId },
    select: { id: true, fileUrl: true },
  });
  const fileName = privateBookletFileName(product?.fileUrl);
  const storageFile = fileName ? null : storageObjectFromUrl(product?.fileUrl);
  if (!product || (!fileName && !storageFile)) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  let allowed = Boolean(await getAuthenticatedAdmin());

  if (!allowed && isSupabaseAuthConfigured()) {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to download your file." }, { status: 401 });
    }
    const paid = await prisma.purchase.findFirst({
      where: { userId: user.id, productId: product.id, status: "PAID" },
      select: { id: true },
    });
    allowed = Boolean(paid);
  } else if (!allowed) {
    // No real sign-in yet: only local development may skip the check.
    if (!authDemoAllowed()) {
      return NextResponse.json({ error: SIGN_IN_NOT_READY_MESSAGE }, { status: 503 });
    }
    allowed = true;
  }

  if (!allowed) {
    return NextResponse.json({ error: "This file isn't in your library yet." }, { status: 403 });
  }

  if (storageFile) {
    return redirectToSignedStorageFile(storageFile);
  }

  let file: Buffer;
  try {
    file = await readFile(path.join(BOOKLET_DIR, fileName!));
  } catch {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
