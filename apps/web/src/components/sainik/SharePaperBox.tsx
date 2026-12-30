"use client";

import { useState } from "react";
import { Copy, Facebook, MessageCircle } from "lucide-react";

/**
 * Asks parents who took the free Paper 1 to pass it on to other Sainik
 * parents: WhatsApp groups, Facebook, or their Instagram/WhatsApp status
 * (copy the message and paste it there). Nothing is promised in return.
 */
export function SharePaperBox({ message, shareUrl }: { message: string; shareUrl: string }) {
  const [copied, setCopied] = useState(false);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-emerald-400/30 bg-slate-900/80 p-5 text-left">
      <p className="font-semibold text-white">🙏 और सैनिक स्कूल अभिभावकों को जानते हैं? उन्हें भी पेपर 1 भेजें।</p>
      <p className="mt-1 text-sm text-slate-300">
        Know other Sainik parents? Share the free Paper 1 in your WhatsApp groups, on Facebook, or on your Instagram or WhatsApp status.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp पर भेजें
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-bold text-slate-100 hover:bg-slate-800"
        >
          <Facebook className="h-4 w-4" /> Facebook
        </a>
        <button
          type="button"
          onClick={copyMessage}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-bold text-slate-100 hover:bg-slate-800"
        >
          <Copy className="h-4 w-4" /> {copied ? "Copied" : "Copy for status"}
        </button>
      </div>
    </div>
  );
}
