"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AISSEE_EXAM_LABEL, SAINIK_PAGE_PATH } from "@/lib/marketing/sainikCampaign";
import { AisseeCountdown } from "@/components/sainik/AisseeCountdown";

/** Slim New Year strip above the homepage hero: exam date, days left, one tap to the Sainik page. */
export function SainikCampaignBanner() {
  return (
    <Link
      href={SAINIK_PAGE_PATH}
      className="group block bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-slate-950 transition-opacity hover:opacity-95"
    >
      <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <span>🎯 Target 2027: Sainik School (AISSEE) exam on {AISSEE_EXAM_LABEL}, time is short</span>
        <span className="rounded-full bg-slate-950/90 px-2.5 py-0.5 text-amber-300">
          <AisseeCountdown compact />
        </span>
        <span className="inline-flex items-center gap-1 underline-offset-2 group-hover:underline">
          Free Paper 1 and the last-month plan from Vedic Neev and VedicMindAI
          <ArrowRight className="h-4 w-4" />
        </span>
      </span>
    </Link>
  );
}
