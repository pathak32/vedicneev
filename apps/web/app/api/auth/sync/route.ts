import { NextResponse } from "next/server";
import { prisma, type ExamType } from "@vedicneev/db";
import { createSupabaseServerClient, isSupabaseAuthConfigured, toAppPhone } from "@vedicneev/auth";

import { authDemoAllowed, SIGN_IN_NOT_READY_MESSAGE } from "@/lib/auth/demoMode";

export async function POST(req: Request) {
  try {
    const { phone, targetExam, completedVedicMindBasics } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: "Phone number required" }, { status: 400 });
    }

    // This route writes to the account for whatever phone it's sent, so it
    // must never trust the browser on the live site. With real sign-in it
    // only touches the signed-in person's own account; without it, it's
    // demo-only.
    if (isSupabaseAuthConfigured()) {
      const supabase = createSupabaseServerClient();
      const {
        data: { user: authUser },
      } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
      if (!authUser?.phone || toAppPhone(authUser.phone) !== phone) {
        return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
      }
    } else if (!authDemoAllowed()) {
      return NextResponse.json({ error: SIGN_IN_NOT_READY_MESSAGE }, { status: 503 });
    }

    // targetExam is optional and, when present, always the currently-active
    // student's — there's no per-student row in Postgres yet (see
    // apps/web/src/lib/auth/resolveDbUser.ts), so this mirrors the same
    // collapse-to-one-parent-row convention every other table already uses.
    const examUpdate: { targetExam?: ExamType } = targetExam ? { targetExam: targetExam as ExamType } : {};
    // Set-once flag from the Vedic Mind AI ecosystem referral (see
    // src/lib/ecosystem/attribution.ts) — only ever written `true`, never
    // cleared back to `false` by a later sync that lacks it.
    const vedicMindUpdate =
      completedVedicMindBasics === true ? { completedVedicMindBasics: true } : {};

    const user = await prisma.user.upsert({
      where: { phone },
      update: {
        phoneVerifiedAt: new Date(),
        ...examUpdate,
        ...vedicMindUpdate,
      },
      create: {
        phone,
        phoneVerifiedAt: new Date(),
        role: "PARENT",
        ...examUpdate,
        ...vedicMindUpdate,
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error("Auth sync error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
