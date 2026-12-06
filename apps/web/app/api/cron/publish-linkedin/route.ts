import { NextResponse } from "next/server";
import { prisma } from "@vedicneev/db";

import { composeLinkedInPost } from "@/lib/linkedin/composePost";
import { publishLinkedInPost } from "@/lib/linkedin/linkedinService";
import { mirrorToCompanyPage } from "@/lib/linkedin/pageMirror";
import { getPostCard } from "@/lib/linkedin/cardFetch";

/**
 * Vercel Cron target (see vercel.json) that posts SCHEDULED content blocks
 * whose scheduledFor time has arrived. Unlike the manual /api/linkedin/publish
 * route, there is deliberately NO mock fallback here: with no LinkedIn
 * credentials configured it publishes nothing and leaves every block
 * SCHEDULED, so an unattended run can never mark a post PUBLISHED that
 * never actually went out.
 *
 * Posts at most MAX_PER_RUN blocks per invocation; a failed post stays
 * SCHEDULED and is retried on the next run.
 */
export const dynamic = "force-dynamic";

const MAX_PER_RUN = 1;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured on the server." }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!process.env.LINKEDIN_ACCESS_TOKEN || !process.env.LINKEDIN_AUTHOR_URN) {
    return NextResponse.json({ success: false, published: 0, error: "LinkedIn credentials not configured — nothing posted." });
  }

  const due = await prisma.contentBlock.findMany({
    where: { status: "SCHEDULED", scheduledFor: { lte: new Date() } },
    orderBy: { scheduledFor: "asc" },
    take: MAX_PER_RUN,
  });

  const results: { id: string; ok: boolean; error?: string }[] = [];
  let tokenExpired = false;
  for (const block of due) {
    const text = composeLinkedInPost(block);
    // Maths posts get an image card when LINKEDIN_IMAGE_CARDS=true; null means plain text.
    const card = await getPostCard(block);
    const result = await publishLinkedInPost(text, card ? { bytes: card.bytes, altText: card.altText } : undefined);
    if (card && result.imageSkipped) console.warn("[LinkedIn card] image could not be attached; posted as text.");
    if (!result.success) {
      results.push({ id: block.id, ok: false, error: result.error });
      if (result.tokenExpired) tokenExpired = true;
      continue;
    }
    await prisma.contentBlock.update({
      where: { id: block.id },
      data: { status: "PUBLISHED", publishedAt: new Date(), linkedinPostUrn: result.postUrn },
    });
    // Best-effort copy to the Company Page via Make.com; never affects the result above.
    const mirror = await mirrorToCompanyPage({ blockId: block.id, text, imageUrl: card?.url });
    if (mirror.attempted && !mirror.ok) console.warn("[LinkedIn page mirror] failed:", mirror.error);
    results.push({ id: block.id, ok: true });
  }

  const published = results.filter((r) => r.ok).length;
  // A failed post answers 502, not 200, so the scheduler's own failure alert
  // (GitHub's red run and email, cron-job.org's failure notice) fires instead of
  // reporting a quiet success. An expired token is called out by name.
  if (results.some((r) => !r.ok)) {
    return NextResponse.json(
      {
        success: false,
        published,
        tokenExpired,
        error: tokenExpired ? "LinkedIn access token expired or revoked. Generate a new LINKEDIN_ACCESS_TOKEN and redeploy." : "A scheduled post failed to publish.",
        results,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ success: true, published, results });
}
