import { NextResponse } from "next/server";

import { getCoursePack } from "@/lib/packs/catalog";
import { createUsdOrder, packIsReady, uploadedCourseFiles } from "@/lib/packs/server";

// Creates a Razorpay order in US dollars for one PDF course. The price comes
// from the catalog on the server, never from the browser.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { slug?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const pack = typeof body.slug === "string" ? getCoursePack(body.slug) : null;
  if (!pack) return NextResponse.json({ error: "Unknown course." }, { status: 404 });

  // Never take money for a course whose PDFs aren't uploaded yet.
  if (!packIsReady(pack, await uploadedCourseFiles())) {
    return NextResponse.json({ error: "This course isn't ready to buy yet. Please check back soon." }, { status: 503 });
  }

  try {
    const order = await createUsdOrder(pack);
    return NextResponse.json({ ...order, title: pack.title });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not start checkout." },
      { status: 502 }
    );
  }
}
