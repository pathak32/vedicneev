import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Download, MessageCircle } from "lucide-react";
import { prisma } from "@vedicneev/db";

import { SITE_URL } from "@/lib/siteConfig";
import {
  AISSEE_EXAM_LABEL,
  FREE_PAPER_1,
  SAINIK_PACK_MRP,
  SAINIK_PACK_PRICE,
  SAINIK_PACK_PRODUCT_ID,
  SAINIK_PAGE_PATH,
  sainikShareMessage,
  sainikShareUrl,
} from "@/lib/marketing/sainikCampaign";
import { AisseeCountdown } from "@/components/sainik/AisseeCountdown";
import { SharePaperBox } from "@/components/sainik/SharePaperBox";

// Re-checks every 5 minutes whether the ₹99 pack is on sale yet, without a database call per visit.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Sainik School 2027 Mock Test: Free Paper 1, Exam Date 31 Jan | AISSEE Class 6 & 9",
  description:
    "AISSEE 2027 (Sainik School entrance) is on 31 January 2027. Download a free full mock Paper 1, see the exact pattern, and follow the key points for the last month. Class 6 and Class 9.",
  alternates: { canonical: `${SITE_URL}${SAINIK_PAGE_PATH}` },
  openGraph: {
    title: "Sainik School 2027: the key points that turn your dream into reality",
    description: "Exam on 31 January 2027. Free mock Paper 1, real pattern, and a last-month plan for Class 6 and 9.",
    url: `${SITE_URL}${SAINIK_PAGE_PATH}`,
    type: "website",
  },
};

const KEY_POINTS: Array<{ title: string; hi: string; body: string }> = [
  {
    title: "Know the paper inside out",
    hi: "पैटर्न पूरा समझें",
    body: "Class 6 has 125 questions for 300 marks in 150 minutes. Every question carries marks, and there is no negative marking, so no question should be left blank.",
  },
  {
    title: "Mathematics decides the result",
    hi: "गणित ही असली खेल है",
    body: "In Class 6, Mathematics is 50 questions and 150 of the 300 marks. In Class 9 it is 200 of 400. One extra hour of maths each day pays more than anything else.",
  },
  {
    title: "A full mock every 3 days, on OMR",
    hi: "हर 3 दिन में एक पूरा मॉक",
    body: "Sit the full paper in one go at 2 PM, the real exam time, and fill an OMR sheet. Speed and stamina only come from full papers.",
  },
  {
    title: "Fix every mistake the same day",
    hi: "गलती उसी दिन सुधारें",
    body: "Spend as long checking a mock as writing it. Note each wrong answer and redo it the next morning. This is where most marks come from in the last month.",
  },
  {
    title: "Speed with Vedic shortcuts",
    hi: "वैदिक शॉर्टकट से तेज़ी",
    body: "Squares, multiplication near 100 and quick percentage tricks save minutes in the arithmetic section. Our answer keys show the shortcut for each question.",
  },
  {
    title: "20 minutes of GK and language daily",
    hi: "रोज़ 20 मिनट GK और भाषा",
    body: "Each is 25 questions and 50 marks in Class 6. Small daily revision beats a last-week cram.",
  },
  {
    title: "Last week: revise, sleep, stay calm",
    hi: "आख़िरी हफ़्ता: दोहराएँ, सोएँ, शांत रहें",
    body: "No new topics in the final week. Revise your mistake notes, sleep on time and keep the admit card and documents ready the night before.",
  },
];

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "When is the Sainik School entrance exam (AISSEE) 2027?",
    a: `AISSEE 2027 is on ${AISSEE_EXAM_LABEL}. Check the NTA AISSEE site for the admit card and exam city details.`,
  },
  {
    q: "What is the AISSEE 2027 Class 6 exam pattern?",
    a: "125 multiple-choice questions, 300 marks, 150 minutes: Mathematics 50 questions (150 marks), Intelligence 25 (50), Language 25 (50) and General Knowledge 25 (50).",
  },
  {
    q: "What is the AISSEE 2027 Class 9 exam pattern?",
    a: "150 questions, 400 marks, 180 minutes: Mathematics 50 questions (200 marks), Intelligence, English, General Science and Social Science 25 questions (50 marks) each.",
  },
  {
    q: "Is the mock Paper 1 really free?",
    a: "Yes. Paper 1 for Class 6 and Class 9 is a free full-length PDF with an answer key. Papers 2 to 5 for Class 6 are a ₹99 pack.",
  },
  {
    q: "Are these official NTA papers?",
    a: "No. They are unofficial practice papers written on the real AISSEE pattern by Vedic Neev and VedicMindAI.",
  },
];

async function packOnSale(): Promise<boolean> {
  try {
    const product = await prisma.product.findUnique({
      where: { id: SAINIK_PACK_PRODUCT_ID },
      select: { isActive: true },
    });
    return Boolean(product?.isActive);
  } catch {
    return false;
  }
}

function whatsAppLink(): string | null {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent("SAINIK")}`;
}

export default async function SainikSchool2027Page() {
  const onSale = await packOnSale();
  const whatsapp = whatsAppLink();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <main className="flex flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-950 px-4 py-16 text-center text-white sm:py-24">
        <div className="pointer-events-none absolute -left-24 top-0 h-[380px] w-[520px] rounded-full bg-amber-500/15 blur-[120px]" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-[380px] w-[520px] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="relative mx-auto max-w-3xl space-y-6">
          <p className="inline-block rounded-full border border-amber-400/40 bg-slate-900 px-4 py-1.5 text-xs font-semibold text-amber-400">
            Target: AISSEE 2027 on {AISSEE_EXAM_LABEL} · limited time
          </p>
          <h1 className="text-[clamp(1.9rem,5vw,3.4rem)] font-black leading-tight">
            Sainik School 2027: the key points that turn your dream into reality
          </h1>
          <p className="text-lg text-slate-300">
            Only a few weeks are left to crack it. VedicMindAI and Vedic Neev bring you the papers, the plan and the practice for this last stretch.
          </p>
          <p className="text-base text-slate-400">समय कम है। सैनिक स्कूल का सपना आख़िरी हफ़्तों की सही तैयारी से सच होता है।</p>
          <AisseeCountdown />
          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <a
              href={FREE_PAPER_1.class6}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-bold text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400"
            >
              <Download className="h-5 w-5" /> Free Paper 1 (Class 6)
            </a>
            <a
              href={FREE_PAPER_1.class9}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/60 px-6 py-3 font-bold text-amber-300 hover:bg-slate-900"
            >
              <Download className="h-5 w-5" /> Free Paper 1 (Class 9)
            </a>
          </div>
          {whatsapp ? (
            <a href={whatsapp} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-400 hover:underline">
              <MessageCircle className="h-4 w-4" /> Or get it on WhatsApp: send the word SAINIK
            </a>
          ) : null}
          <SharePaperBox message={sainikShareMessage(SITE_URL)} shareUrl={sainikShareUrl(SITE_URL)} />
        </div>
      </section>

      {/* The pack */}
      <section className="mx-auto w-full max-w-4xl px-4 py-14">
        <h2 className="text-center text-2xl font-bold text-foreground sm:text-3xl">Finished Paper 1? Take the next four.</h2>
        <p className="mt-2 text-center text-muted-foreground">पेपर 1 के बाद अगले चार पेपर, असली पैटर्न पर।</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-6 dark:bg-amber-950/20 md:col-span-1">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">Most picked</p>
            <h3 className="mt-1 text-lg font-bold text-foreground">Class 6 Mock Pack: Papers 2 to 5</h3>
            <p className="mt-2 text-sm text-muted-foreground">4 full papers, 125 questions each, answer keys with Vedic shortcuts. PDF, print at home.</p>
            <p className="mt-4 text-3xl font-black text-foreground">
              ₹{SAINIK_PACK_PRICE} <span className="text-base font-medium text-muted-foreground line-through">₹{SAINIK_PACK_MRP}</span>
            </p>
            {onSale ? (
              <Link
                href={`/buy/${SAINIK_PACK_PRODUCT_ID}`}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 font-bold text-slate-950 hover:bg-amber-400"
              >
                Buy for ₹{SAINIK_PACK_PRICE} <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-center text-sm font-semibold text-muted-foreground">Opening very soon</p>
            )}
          </div>
          <div className="rounded-2xl border border-border p-6">
            <h3 className="text-lg font-bold text-foreground">Question bank booklets</h3>
            <p className="mt-2 text-sm text-muted-foreground">Chapter-wise AISSEE practice for Class 6 and Class 9, in English, Hindi and more languages.</p>
            <Link href="/store?exam=AISSEE" className="mt-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              See Sainik booklets <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-2xl border border-border p-6">
            <h3 className="text-lg font-bold text-foreground">Free online mock</h3>
            <p className="mt-2 text-sm text-muted-foreground">Take a timed AISSEE mock on your phone or laptop and get a section-wise score.</p>
            <Link href="/exam/live/aissee-class-6" className="mt-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              Start the Class 6 mock <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Key points */}
      <section className="bg-muted/40 px-4 py-14">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-center text-2xl font-bold text-foreground sm:text-3xl">7 key points for the last month</h2>
          <p className="mt-2 text-center text-muted-foreground">आख़िरी महीने की 7 ज़रूरी बातें</p>
          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {KEY_POINTS.map((point, index) => (
              <li key={point.title} className="rounded-2xl border border-border bg-background p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 font-bold text-slate-950">{index + 1}</span>
                  <div>
                    <h3 className="font-bold text-foreground">{point.title}</h3>
                    <p className="text-sm font-medium text-amber-700 dark:text-amber-400">{point.hi}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{point.body}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pattern */}
      <section className="mx-auto w-full max-w-4xl px-4 py-14">
        <h2 className="text-center text-2xl font-bold text-foreground sm:text-3xl">AISSEE 2027 exam pattern</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {[
            {
              title: "Class 6 · 150 minutes · 300 marks",
              rows: [["Mathematics", "50", "150"], ["Intelligence", "25", "50"], ["Language", "25", "50"], ["General Knowledge", "25", "50"]],
            },
            {
              title: "Class 9 · 180 minutes · 400 marks",
              rows: [["Mathematics", "50", "200"], ["Intelligence", "25", "50"], ["English", "25", "50"], ["General Science", "25", "50"], ["Social Science", "25", "50"]],
            },
          ].map((table) => (
            <div key={table.title} className="overflow-hidden rounded-2xl border border-border">
              <p className="bg-slate-950 px-4 py-2 text-sm font-bold text-amber-400">{table.title}</p>
              <table className="w-full text-sm">
                <thead className="bg-muted text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Section</th>
                    <th className="px-4 py-2 font-semibold">Questions</th>
                    <th className="px-4 py-2 font-semibold">Marks</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map(([section, q, m]) => (
                    <tr key={section} className="border-t border-border">
                      <td className="px-4 py-2 text-foreground">{section}</td>
                      <td className="px-4 py-2 text-foreground">{q}</td>
                      <td className="px-4 py-2 text-foreground">{m}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
          <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> Exam date: {AISSEE_EXAM_LABEL}, pen-and-paper on an OMR sheet.</li>
          <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> Unofficial practice papers on the real pattern. Always check notices on the NTA AISSEE site.</li>
        </ul>
      </section>

      {/* FAQ */}
      <section className="bg-muted/40 px-4 py-14">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-2xl font-bold text-foreground sm:text-3xl">Parents ask</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((f) => (
              <details key={f.q} className="rounded-2xl border border-border bg-background p-4">
                <summary className="cursor-pointer font-semibold text-foreground">{f.q}</summary>
                <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-slate-950 px-4 py-14 text-center text-white">
        <h2 className="text-2xl font-bold sm:text-3xl">Time is short. Start with Paper 1 today.</h2>
        <p className="mt-2 text-slate-300">आज पेपर 1 से शुरुआत करें। हर दिन मायने रखता है।</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href={FREE_PAPER_1.class6} className="rounded-xl bg-amber-500 px-6 py-3 font-bold text-slate-950 hover:bg-amber-400">Free Paper 1, Class 6</a>
          <a href={FREE_PAPER_1.class9} className="rounded-xl border border-amber-400/60 px-6 py-3 font-bold text-amber-300 hover:bg-slate-900">Free Paper 1, Class 9</a>
        </div>
        <SharePaperBox message={sainikShareMessage(SITE_URL)} shareUrl={sainikShareUrl(SITE_URL)} />
        <p className="mt-6 text-sm text-slate-400">
          Daily 10-minute maths practice for younger children:{" "}
          <a href="https://www.vedicmindai.in" className="font-semibold text-amber-400 hover:underline">VedicMindAI</a>
        </p>
      </section>
    </main>
  );
}
