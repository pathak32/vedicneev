"use client";

import { useEffect, useState } from "react";

import { AISSEE_EXAM_AT } from "@/lib/marketing/sainikCampaign";

function partsLeft(now: number) {
  const ms = Math.max(0, new Date(AISSEE_EXAM_AT).getTime() - now);
  return {
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor((ms / 3_600_000) % 24),
    minutes: Math.floor((ms / 60_000) % 60),
    seconds: Math.floor((ms / 1000) % 60),
  };
}

/** Live countdown to AISSEE 2027 exam day. Renders nothing until mounted, so the server and browser never disagree on the numbers. */
export function AisseeCountdown({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (now === null) return <span aria-hidden className={compact ? "inline-block w-16" : "block h-20"} />;
  const left = partsLeft(now);

  if (compact) {
    return (
      <span className="font-bold tabular-nums">
        {left.days} days left
      </span>
    );
  }

  const cells: Array<[number, string, string]> = [
    [left.days, "Days", "दिन"],
    [left.hours, "Hours", "घंटे"],
    [left.minutes, "Minutes", "मिनट"],
    [left.seconds, "Seconds", "सेकंड"],
  ];

  return (
    <div className="flex justify-center gap-3" role="timer" aria-live="off">
      {cells.map(([value, en, hi]) => (
        <div key={en} className="w-20 rounded-2xl border border-amber-400/30 bg-slate-900/80 px-2 py-3 text-center sm:w-24">
          <div className="text-3xl font-black tabular-nums text-amber-400 sm:text-4xl">{String(value).padStart(2, "0")}</div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {en} · {hi}
          </div>
        </div>
      ))}
    </div>
  );
}
