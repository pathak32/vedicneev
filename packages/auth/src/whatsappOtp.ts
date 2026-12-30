import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";
import { formatWhatsAppOtpPayload, validateWhatsAppPayload, type WhatsAppOtpButtonType } from "@vedicneev/engine";

import { generateOtpCode, hashOtpCode, otpCodeMatches } from "./otpCrypto";
import { toSupabasePhoneDigits } from "./phoneFormat";
import { resolveDbUser } from "./resolveDbUser";
import { createSupabaseAdminClient } from "./supabaseAdminClient";
import { createSupabaseServerClient } from "./supabaseServerClient";
import { isSupabaseAuthConfigured } from "./env";

/**
 * WhatsApp-delivered OTP login — a from-scratch mechanism (own PhoneOtp
 * table, own hashing/expiry/attempt-limiting), not Supabase's built-in
 * phone provider, since that only delivers via a paid third-party SMS
 * gateway (Twilio/MSG91/etc.) this project isn't using. Delivery reuses
 * whatever WHATSAPP_ACCESS_TOKEN/WHATSAPP_PHONE_NUMBER_ID credentials the
 * calling app has configured for its own report/message sending.
 *
 * On a verified code, bridges into a real Supabase session (when a
 * Supabase project is configured) via the service-role Admin API — see
 * bridgeToSupabaseSession below for exactly how and why. When Supabase
 * isn't configured, falls back to a plain phone-keyed User upsert, the same
 * demo-mode convention every other integration in this codebase uses, so
 * local/demo dev keeps working without live credentials.
 *
 * Extracted from apps/web (originally src/lib/auth/whatsappOtpServer.ts)
 * into this shared package so apps/omrtest's InstituteAdmin login can reuse
 * the exact same, already-tested flow instead of a second implementation —
 * an InstituteAdmin authenticates with the same phone-OTP-to-Supabase
 * bridge as any other User (see packages/db's InstituteAdmin comment);
 * only the authorization layered on top (is this User also an
 * InstituteAdmin) differs per app.
 *
 * Called by each app's own thin HTTP adapters — e.g.
 * apps/web/app/api/auth/whatsapp/send-otp+verify-otp/route.ts and
 * apps/omrtest's equivalent — so the send/verify halves stay two thin
 * adapters over one implementation instead of drifting apart.
 */

export const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;
const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 30;
const GRAPH_API_VERSION = process.env.WHATSAPP_API_VERSION || "v20.0";
// Must match the template name/language exactly as approved in Meta's
// WhatsApp Manager — a mismatch here (e.g. the old "otp_login" default,
// when the actually-approved template is named "auth_login") is what
// produces Meta error #132001 "Template name does not exist in the
// translation": Meta resolves (name, language.code) together, so either
// field being wrong looks like a missing-translation error, not a
// missing-template error.
const OTP_TEMPLATE_NAME = process.env.WHATSAPP_TEMPLATE_NAME || "auth_login";
const OTP_TEMPLATE_LANG = process.env.WHATSAPP_TEMPLATE_LANG || "en";
// Set only if the approved template was created with a button (Meta's
// WhatsApp Manager defaults new Authentication templates to one) — see
// formatWhatsAppOtpPayload's WhatsAppOtpButtonType doc for what each value
// sends. Defaults to "NONE" (body-only), the shape this code has always
// sent; a body-only payload against a template that actually has a button
// is what produces Meta error #131008 ("Required parameter is missing").
const rawButtonType = (process.env.WHATSAPP_TEMPLATE_BUTTON_TYPE || "NONE").toUpperCase();
const OTP_TEMPLATE_BUTTON_TYPE: WhatsAppOtpButtonType =
  rawButtonType === "COPY_CODE" || rawButtonType === "URL" ? rawButtonType : "NONE";

function toE164(phone: string): string {
  return `+91${phone}`;
}

/**
 * A deterministic, never-delivered "email" used only as the identity field
 * Supabase's magic-link Admin API requires — this project is phone-first
 * and has no real email for these users. Never written to Prisma's
 * User.email (that column is for a real address); purely an internal
 * Supabase Auth implementation detail, recomputed from phone on every
 * login rather than looked up, so no phone -> Supabase-user mapping needs
 * to be stored anywhere but our own User.id (see resolveDbUser.ts).
 */
function syntheticSupabaseEmail(phone: string): string {
  return `phone-91${phone}@phone.internal.vedicneev.com`;
}

export async function sendWhatsAppOtp(phone: string): Promise<NextResponse> {
  const recent = await prisma.phoneOtp.findFirst({ where: { phone }, orderBy: { createdAt: "desc" } });
  if (recent && Date.now() - recent.createdAt.getTime() < RESEND_COOLDOWN_SECONDS * 1000) {
    return NextResponse.json(
      { success: false, error: `Please wait a moment before requesting another code.` },
      { status: 429 }
    );
  }

  const code = generateOtpCode();
  await prisma.phoneOtp.create({
    data: {
      phone,
      codeHash: hashOtpCode(code, phone),
      expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000),
    },
  });

  const payload = formatWhatsAppOtpPayload(
    code,
    toE164(phone),
    OTP_TEMPLATE_NAME,
    OTP_TEMPLATE_LANG,
    OTP_TEMPLATE_BUTTON_TYPE
  );
  const validation = validateWhatsAppPayload(payload);
  if (!validation.valid) {
    return NextResponse.json({ success: false, error: validation.errors.join(" ") }, { status: 500 });
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    // On the live site, saying "sent" when nothing was sent would strand
    // people, so fail clearly instead (AUTH_DEMO_MODE=true keeps the old
    // log-only behaviour for testing).
    if (process.env.NODE_ENV === "production" && process.env.AUTH_DEMO_MODE !== "true") {
      return NextResponse.json(
        { success: false, error: "WhatsApp sign-in is being set up and will open soon." },
        { status: 503 }
      );
    }
    // eslint-disable-next-line no-console
    console.info(`[mock WhatsApp OTP] Code for +91${phone}: ${code} (no WhatsApp credentials configured)`);
    return NextResponse.json({ success: true, mock: true });
  }

  try {
    const response = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      // Meta's top-level error.message is often a generic category (e.g.
      // "There's an issue with the parameters in your template") — the
      // actually-actionable specifics (which parameter, what was expected)
      // live in error.error_data.details, which this surfaces too instead
      // of forcing a round-trip through server logs to see it.
      const details = data?.error?.error_data?.details;
      const message = data?.error?.message ?? "WhatsApp API error.";
      // error.message alone can be as generic as "Authentication Error" —
      // type/code/error_subcode is what actually distinguishes an expired
      // token from a permissions/scope problem. Logged raw (not returned to
      // the client — code/subcode aren't meaningful to an end user) so this
      // is diagnosable from Vercel's Runtime Logs on the next failure.
      // eslint-disable-next-line no-console
      console.error("[sendWhatsAppOtp] Graph API error:", JSON.stringify(data?.error ?? data));
      return NextResponse.json(
        { success: false, mock: false, error: details ? `${message} — ${details}` : message },
        { status: 502 }
      );
    }
    return NextResponse.json({ success: true, mock: false });
  } catch (error) {
    return NextResponse.json(
      { success: false, mock: false, error: error instanceof Error ? error.message : "Failed to send." },
      { status: 502 }
    );
  }
}

export async function verifyWhatsAppOtp(phone: string, code: string | undefined): Promise<NextResponse> {
  if (!code) {
    return NextResponse.json({ success: false, error: "code is required." }, { status: 400 });
  }

  const pending = await prisma.phoneOtp.findFirst({
    where: { phone, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });

  if (!pending) {
    return NextResponse.json({ success: false, error: "No pending code for this number. Request a new OTP." }, { status: 400 });
  }
  if (pending.expiresAt.getTime() < Date.now()) {
    return NextResponse.json({ success: false, error: "This code has expired. Request a new OTP." }, { status: 400 });
  }
  if (pending.attempts >= MAX_ATTEMPTS) {
    return NextResponse.json({ success: false, error: "Too many incorrect attempts. Request a new OTP." }, { status: 429 });
  }

  if (!otpCodeMatches(code, phone, pending.codeHash)) {
    await prisma.phoneOtp.update({ where: { id: pending.id }, data: { attempts: { increment: 1 } } });
    return NextResponse.json({ success: false, error: "Incorrect OTP." }, { status: 400 });
  }

  await prisma.phoneOtp.update({ where: { id: pending.id }, data: { consumedAt: new Date() } });

  if (!isSupabaseAuthConfigured()) {
    // No Supabase project configured — same phone-only upsert
    // apps/web/app/api/auth/sync/route.ts already does, so local/demo dev
    // keeps working without live credentials.
    const user = await prisma.user.upsert({
      where: { phone },
      update: { phoneVerifiedAt: new Date() },
      create: { phone, phoneVerifiedAt: new Date(), role: "PARENT" },
    });
    return NextResponse.json({ success: true, mock: true, user: { id: user.id, phone: user.phone } });
  }

  const bridged = await bridgeToSupabaseSession(phone);
  if ("error" in bridged) {
    return NextResponse.json({ success: false, error: bridged.error }, { status: 502 });
  }

  const dbUser = await resolveDbUser({ id: bridged.authUserId, phone });
  return NextResponse.json({ success: true, mock: false, user: { id: dbUser.id, phone: dbUser.phone } });
}

export type BridgeResult = { authUserId: string } | { error: string };

/**
 * Turns a WhatsApp-verified phone number into a real Supabase session,
 * using the service-role Admin API (Supabase's phone provider can't verify
 * a code it didn't itself issue, so supabase.auth.verifyOtp isn't usable
 * here — this is the documented alternative: admin-generate a magic-link
 * token, then redeem it through a cookie-aware server client so the
 * resulting sb-access-token/sb-refresh-token cookies land on THIS route's
 * response automatically):
 *
 * Exported so a password/PIN login route (see apps/omrtest's
 * password-login route) can issue the exact same kind of session for an
 * already-verified phone — "verified" by whatever means that caller used
 * (OTP here, a bcrypt password/PIN compare there) — satisfying "session
 * creation and role resolution remain identical regardless of the chosen
 * login method" by construction: both paths call this one function.
 *
 * 1. admin.createUser — ensures a Supabase auth user exists for this phone
 *    (idempotent; "already registered" is expected and ignored on repeat
 *    logins, since generateLink doesn't require creating the user itself
 *    for an existing one).
 * 2. admin.generateLink({ type: "magiclink" }) — mints a one-time
 *    hashed_token for that identity, without emailing anything (the
 *    "email" here is the synthetic, never-delivered address from
 *    syntheticSupabaseEmail; nothing is sent to it).
 * 3. A regular (anon-key) server client redeems that token via
 *    auth.verifyOtp({ token_hash, type: "magiclink" }) — Supabase's normal
 *    session-issuing path, so cookies get set exactly as they would for
 *    any real magic-link sign-in. createSupabaseServerClient's shared
 *    cookie domain (see env.ts) is what makes that resulting session
 *    readable on the OTHER subdomain too, regardless of which app's route
 *    handler this function runs inside.
 */
export async function bridgeToSupabaseSession(phone: string): Promise<BridgeResult> {
  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return { error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server." };
  }

  const email = syntheticSupabaseEmail(phone);

  const { error: createError } = await adminClient.auth.admin.createUser({
    phone: toSupabasePhoneDigits(phone),
    email,
    phone_confirm: true,
    email_confirm: true,
  });
  // Idempotent: an existing user for this phone/email is the expected case
  // on every login after the first, not a real failure.
  if (createError && !/already been registered|already exists/i.test(createError.message)) {
    return { error: `Could not provision the Supabase user: ${createError.message}` };
  }

  const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  if (linkError || !linkData?.properties?.hashed_token) {
    return { error: `Could not mint a session token: ${linkError?.message ?? "no hashed_token returned"}` };
  }

  const serverClient = createSupabaseServerClient();
  if (!serverClient) {
    return { error: "Supabase server client unavailable." };
  }

  const { data: verifyData, error: verifyError } = await serverClient.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: "magiclink",
  });
  if (verifyError || !verifyData.user) {
    return { error: `Could not establish a session: ${verifyError?.message ?? "no user returned"}` };
  }

  return { authUserId: verifyData.user.id };
}
