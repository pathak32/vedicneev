import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@vedicneev/auth";

import type { StorageObjectRef } from "./bookletFiles";

/**
 * Server-only: import this from a Route Handler (route.ts) and nowhere else,
 * because it uses the service-role Supabase client.
 *
 * Mints a fresh signed link to a paid Storage file that works for two
 * minutes, and sends the browser there. Called only after the caller has
 * checked that this person may have the file, so the link itself is never
 * shown to anyone who hasn't paid, and a copied link stops working quickly.
 */
const SIGNED_LINK_SECONDS = 120;

export async function redirectToSignedStorageFile(file: StorageObjectRef): Promise<NextResponse> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Downloads aren't set up yet. Please try again later." }, { status: 503 });
  }
  const { data, error } = await admin.storage.from(file.bucket).createSignedUrl(file.path, SIGNED_LINK_SECONDS);
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
  const response = NextResponse.redirect(data.signedUrl, 302);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}
