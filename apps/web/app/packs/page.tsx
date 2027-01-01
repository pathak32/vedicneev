import type { Metadata } from "next";

import { PackCard } from "@/components/packs/PackCard";
import { COURSE_PACKS } from "@/lib/packs/catalog";
import { packIsReady, uploadedCourseFiles } from "@/lib/packs/server";

export const dynamic = "force-dynamic";

const title = "PDF Courses: Vedic Maths, Reasoning and Aptitude";
const description =
  "Complete PDF courses from VedicMind AI: Vedic maths, reasoning and aptitude, with worked examples, practice and answer books. Instant download.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/packs" },
  openGraph: { title, description, url: "/packs" },
  twitter: { title, description },
};

export default async function PacksPage() {
  const uploaded = await uploadedCourseFiles();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 md:px-8">
      <header className="flex flex-col gap-3 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">VedicMind AI • Vedic Neev</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
          Complete PDF courses, yours to keep
        </h1>
        <p className="mx-auto max-w-2xl text-muted-foreground">
          Every topic explained step by step, with worked examples, practice questions and a separate answer book.
          Pay once in US dollars and download straight away.
        </p>
      </header>
      <div className="grid gap-5 md:grid-cols-2">
        {COURSE_PACKS.map((pack) => (
          <PackCard key={pack.slug} pack={pack} ready={packIsReady(pack, uploaded)} />
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Prices in US dollars. Secure card payment by Razorpay. See our{" "}
        <a className="underline" href="/delivery-policy">Delivery Policy</a> and{" "}
        <a className="underline" href="/refund-policy">Refund Policy</a>.
      </p>
    </div>
  );
}
