import Link from "next/link";
import { Check } from "lucide-react";

import { formatUsd, percentOff, type CoursePack } from "@/lib/packs/catalog";

/** One course in the /packs list. Server component: no payment code here. */
export function PackCard({ pack, ready }: { pack: CoursePack; ready: boolean }) {
  return (
    <Link
      href={`/packs/${pack.slug}`}
      className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-primary"
    >
      <h2 className="text-lg font-bold text-foreground">{pack.title}</h2>
      <p className="text-sm text-muted-foreground">{pack.blurb}</p>
      <ul className="flex flex-col gap-1 text-sm text-foreground">
        {pack.highlights.map((h) => (
          <li key={h} className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            {h}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-baseline gap-2">
        <span className="text-2xl font-extrabold text-foreground">{formatUsd(pack.priceCents)}</span>
        <span className="text-sm text-muted-foreground line-through">{formatUsd(pack.listPriceCents)}</span>
        <span className="text-sm font-semibold text-emerald-600">{percentOff(pack)}% off</span>
      </div>
      <span className="text-sm font-semibold text-primary">{ready ? "See details and buy" : "Coming soon"}</span>
    </Link>
  );
}
