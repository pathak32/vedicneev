import { prisma } from "@vedicneev/db";

import { localize } from "@/lib/exam/localize";
import type { Multilingual } from "@/lib/exam/types";
import { StorePageClient } from "@/components/store/StorePageClient";
import { localizePreviewSampleQuestions } from "@/lib/store/previewContent";
import type { StoreProduct } from "@/lib/store/types";
import { isExamPaused } from "@/lib/marketing/examFocus";

export const dynamic = "force-dynamic";

/**
 * Digital product storefront — one-time purchases (mock series, the 30-day
 * bootcamp, question booklets, the OMR kit, the mega bundle), distinct from
 * /pricing's recurring Subscription plans. See schema.prisma's Product/
 * PromoCode/Purchase models.
 */
const STORE_EXAMS = ["JNVST", "AISSEE", "RMS", "DPS", "NDA", "CDS", "UPSS", "OTHER"] as const;
type StoreExam = (typeof STORE_EXAMS)[number];

/** Reads ?exam=AISSEE&class=6 so outside links (Sainik page, blogs, WhatsApp) open the store already filtered. */
function readFilters(searchParams: { exam?: string; class?: string }) {
  const exam = searchParams.exam?.toUpperCase();
  const initialExam = STORE_EXAMS.includes(exam as StoreExam) ? (exam as StoreExam) : undefined;
  const cls = searchParams.class?.replace(/\D/g, "");
  const initialClass = cls === "6" ? ("CLASS_6" as const) : cls === "9" ? ("CLASS_9" as const) : undefined;
  return { initialExam, initialClass };
}

export default async function StorePage({ searchParams }: { searchParams: { exam?: string; class?: string } }) {
  const { initialExam, initialClass } = readFilters(searchParams ?? {});
  const products = await prisma.product.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" } });

  // AISSEE focus month: JNVST/RMS/UPSS-only products stay in the database
  // (and in buyers' My Library) but aren't listed. See examFocus.ts.
  const storeProducts: StoreProduct[] = products.filter((product) => !isExamPaused(product.targetExam)).map((product) => ({
    id: product.id,
    title: localize(product.title as Multilingual, "en"),
    description: localize(product.description as Multilingual, "en"),
    productType: product.productType,
    targetExam: product.targetExam,
    targetClass: product.targetClass,
    language: product.language,
    displayPrice: product.displayPrice,
    sellingPrice: product.sellingPrice,
    fileUrl: product.fileUrl,
    previewOutline: (product.previewOutline as string[] | null) ?? null,
    previewSampleQuestions: localizePreviewSampleQuestions(product.previewSampleQuestions, "en"),
    previewOmrImageUrl: product.previewOmrImageUrl,
    previewOmrInstructions: (product.previewOmrInstructions as string[] | null) ?? null,
  }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-2xl font-bold text-foreground">Mock Papers, Booklets & Practice Packs</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        One-time practice packs and bundles — buy once, keep access in your dashboard library forever.
      </p>

      <div className="mt-8">
        <StorePageClient products={storeProducts} initialExam={initialExam} initialClass={initialClass} />
      </div>

      {storeProducts.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No products are live yet — run the database seed scripts first.</p>
      ) : null}
    </div>
  );
}
