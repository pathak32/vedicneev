import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Download, ShieldCheck } from "lucide-react";

import { PackBuyButton } from "@/components/packs/PackBuyButton";
import { COURSE_PACKS, formatUsd, getCoursePack, percentOff } from "@/lib/packs/catalog";
import { packIsReady, uploadedCourseFiles } from "@/lib/packs/server";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const pack = getCoursePack(params.slug);
  if (!pack) return {};
  const title = `${pack.title}: PDF`;
  return {
    title,
    description: pack.blurb,
    alternates: { canonical: `/packs/${pack.slug}` },
    openGraph: { title, description: pack.blurb, url: `/packs/${pack.slug}` },
    twitter: { title, description: pack.blurb },
  };
}

/**
 * The page a YouTube description links to: one course, its price, and one
 * Buy button that opens Razorpay in US dollars.
 */
export default async function PackPage({ params }: { params: { slug: string } }) {
  const pack = getCoursePack(params.slug);
  if (!pack) notFound();
  const ready = packIsReady(pack, await uploadedCourseFiles());
  const bundle = pack.slug === "all-three-courses" ? null : getCoursePack("all-three-courses");

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <ShieldCheck className="h-8 w-8 text-primary" />
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">{pack.title}</h1>
        <p className="text-muted-foreground">{pack.blurb}</p>
      </div>

      <ul className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 text-foreground">
        {pack.highlights.map((h) => (
          <li key={h} className="flex items-start gap-2">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            {h}
          </li>
        ))}
        <li className="flex items-start gap-2">
          <Download className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          Instant download after payment
        </li>
      </ul>

      <div className="flex items-baseline justify-center gap-3">
        <span className="text-4xl font-extrabold text-foreground">{formatUsd(pack.priceCents)}</span>
        <span className="text-lg text-muted-foreground line-through">{formatUsd(pack.listPriceCents)}</span>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-sm font-bold text-emerald-700">
          {percentOff(pack)}% off
        </span>
      </div>

      {ready ? (
        <PackBuyButton slug={pack.slug} label={`Buy now for ${formatUsd(pack.priceCents)}`} />
      ) : (
        <p className="rounded-xl bg-muted p-4 text-center text-sm font-medium text-foreground">
          Coming soon. This course will be ready to buy shortly.
        </p>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Price in US dollars. Secure card payment by Razorpay. Your download page opens as soon as you pay. See our{" "}
        <a className="underline" href="/delivery-policy">Delivery Policy</a> and{" "}
        <a className="underline" href="/refund-policy">Refund Policy</a>.
      </p>

      {bundle ? (
        <p className="text-center text-sm text-foreground">
          Want all three courses?{" "}
          <Link className="font-semibold text-primary underline" href={`/packs/${bundle.slug}`}>
            Get Vedic Maths, Reasoning and Aptitude for {formatUsd(bundle.priceCents)}
          </Link>
        </p>
      ) : null}
      <p className="text-center text-sm">
        <Link className="text-muted-foreground underline" href="/packs">
          See all {COURSE_PACKS.length} options
        </Link>
      </p>
    </div>
  );
}
