import { NextResponse } from "next/server";

import { COURSE_PDF_BUCKET, courseFilePath } from "@/lib/packs/catalog";
import { checkCourseAccess, proofFromParams } from "@/lib/packs/server";
import { redirectToSignedStorageFile } from "@/lib/store/signedFileRedirect";

// Sends one PDF of a paid dollar course: checks the purchase proof in the
// link, then redirects to a two-minute signed Storage link.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const proof = proofFromParams((k) => params.get(k));
  if (!proof) return NextResponse.json({ error: "This download link isn't valid." }, { status: 400 });

  const access = await checkCourseAccess(proof);
  if (!access.ok) {
    const status = access.reason === "invalid" ? 403 : access.reason === "pending" ? 409 : 503;
    return NextResponse.json({ error: access.message }, { status });
  }

  const index = Number(params.get("f"));
  const file = Number.isInteger(index) ? access.pack.files[index] : undefined;
  if (!file) return NextResponse.json({ error: "File not found." }, { status: 404 });

  return redirectToSignedStorageFile({ bucket: COURSE_PDF_BUCKET, path: courseFilePath(file) });
}
