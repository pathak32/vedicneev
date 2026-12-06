import { prisma } from "@vedicneev/db";

import { AdminContentLibraryManager } from "@/components/admin/AdminContentLibraryManager";
import { assessPublishHealth, healthWarning } from "@/lib/linkedin/publishHealth";

export const dynamic = "force-dynamic";

export default async function AdminContentLibraryPage() {
  const blocks = await prisma.contentBlock.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
  const warning = healthWarning(
    assessPublishHealth({
      scheduledTimes: blocks.flatMap((b) => (b.status === "SCHEDULED" && b.scheduledFor ? [b.scheduledFor] : [])),
      tokenExpiresAt: process.env.LINKEDIN_TOKEN_EXPIRES_AT,
    })
  );

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 pb-16">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Content Library</h1>
        <p className="text-sm text-muted-foreground">
          Founder-voice social copy for Vedic Mind AI and VedicNeev — {blocks.length} block{blocks.length === 1 ? "" : "s"}.
        </p>
      </div>

      {warning && (
        <div role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <p className="font-semibold text-foreground">{warning.title}</p>
          <p className="mt-1 text-muted-foreground">{warning.detail}</p>
        </div>
      )}

      <AdminContentLibraryManager initialBlocks={blocks} />
    </div>
  );
}
