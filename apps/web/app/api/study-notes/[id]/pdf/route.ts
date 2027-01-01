import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";
import { isSupabaseAuthConfigured } from "@vedicneev/auth";

import { getAuthenticatedAdmin } from "@/lib/admin/user";
import { authDemoAllowed, SIGN_IN_NOT_READY_MESSAGE } from "@/lib/auth/demoMode";
import { getAuthenticatedUser } from "@/lib/auth/getAuthenticatedUser";
import { storageObjectFromUrl } from "@/lib/store/bookletFiles";
import { redirectToSignedStorageFile } from "@/lib/store/signedFileRedirect";

// Sends one handwritten topic note (the Mistake Vault's study-note links)
// only to someone entitled to the notes: an admin, a parent on Vedic
// All-Access or an AISSEE Exam Pass, or a buyer of that class's notes.
// The note itself is a two-minute signed Storage link, never the
// long-lived one saved in the database.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function mayReadNotes(userId: string, classLevel: number): Promise<boolean> {
  const now = new Date();
  const subscription = await prisma.subscription.findFirst({
    where: {
      parentId: userId,
      status: "ACTIVE",
      OR: [{ validUntil: null }, { validUntil: { gt: now } }],
      AND: [{ OR: [{ plan: "VEDIC_ALL_ACCESS" }, { plan: "EXAM_PASS", targetExam: "AISSEE" }] }],
    },
    select: { id: true },
  });
  if (subscription) return true;

  const targetClass = classLevel === 9 ? "CLASS_9" : "CLASS_6";
  const purchase = await prisma.purchase.findFirst({
    where: {
      userId,
      status: "PAID",
      product: { productType: "STUDY_NOTES", OR: [{ targetClass }, { targetClass: null }] },
    },
    select: { id: true },
  });
  return Boolean(purchase);
}

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const language = new URL(request.url).searchParams.get("lang") === "hi" ? "hi" : "en";
  const note = await prisma.topicNotePdf.findUnique({
    where: { id: params.id },
    select: { classLevel: true, pdfUrlEn: true, pdfUrlHi: true },
  });
  const fileUrl = note ? (language === "hi" ? (note.pdfUrlHi ?? note.pdfUrlEn) : (note.pdfUrlEn ?? note.pdfUrlHi)) : null;
  const storageFile = storageObjectFromUrl(fileUrl);
  if (!note || !storageFile) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  let allowed = Boolean(await getAuthenticatedAdmin());

  if (!allowed && isSupabaseAuthConfigured()) {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to open your notes." }, { status: 401 });
    }
    allowed = await mayReadNotes(user.id, note.classLevel);
  } else if (!allowed) {
    if (!authDemoAllowed()) {
      return NextResponse.json({ error: SIGN_IN_NOT_READY_MESSAGE }, { status: 503 });
    }
    allowed = true;
  }

  if (!allowed) {
    return NextResponse.json({ error: "These notes come with the notes pack or a Vedic All-Access plan." }, { status: 403 });
  }

  return redirectToSignedStorageFile(storageFile);
}
