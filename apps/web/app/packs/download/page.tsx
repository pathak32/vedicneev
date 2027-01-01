import type { Metadata } from "next";
import Link from "next/link";
import { FileDown } from "lucide-react";

import { checkCourseAccess, proofFromParams } from "@/lib/packs/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your PDF downloads",
  robots: { index: false, follow: false },
};

/**
 * Where Razorpay's success handler sends a buyer. The o/p/s values are the
 * purchase proof; the page re-checks them with Razorpay every time it opens,
 * so the buyer can bookmark it and come back later.
 */
export default async function PackDownloadPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const one = (k: string) => {
    const v = searchParams[k];
    return typeof v === "string" ? v : null;
  };
  const proof = proofFromParams(one);
  const access = proof
    ? await checkCourseAccess(proof)
    : ({ ok: false, reason: "invalid", message: "This download link isn't valid. Please use the link from your purchase." } as const);

  if (!access.ok || !proof) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-foreground">
          {!access.ok && access.reason === "pending" ? "Almost there" : "We couldn't open your downloads"}
        </h1>
        <p className="text-muted-foreground">{access.ok ? "" : access.message}</p>
        <p className="text-sm text-muted-foreground">
          Paid and still stuck? Email <strong>admin@vedicmindai.in</strong> with the payment reference from your
          Razorpay receipt, and we&rsquo;ll send your PDFs.
        </p>
        <Link href="/packs" className="text-sm font-semibold text-primary underline">
          Back to the courses
        </Link>
      </div>
    );
  }

  const base = new URLSearchParams({ o: proof.orderId, p: proof.paymentId, s: proof.signature });
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6 px-4 py-16">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-extrabold text-foreground">Thank you! Your PDFs are ready</h1>
        <p className="text-muted-foreground">{access.pack.title}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {access.pack.files.map((file, i) => {
          const q = new URLSearchParams(base);
          q.set("f", String(i));
          return (
            <li key={file.objectName}>
              <a
                href={`/api/packs/file?${q.toString()}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition hover:border-primary"
              >
                <FileDown className="h-6 w-6 shrink-0 text-primary" />
                <span className="flex flex-col">
                  <span className="font-semibold text-foreground">{file.label}</span>
                  <span className="text-xs text-muted-foreground">PDF, {file.pages} pages</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="rounded-xl bg-muted p-4 text-sm text-foreground">
        Bookmark this page: it is your download link, and it keeps working. Razorpay also emails you a payment
        receipt.
      </p>
      <p className="text-center text-sm text-muted-foreground">
        Keep learning free on <a className="underline" href="https://vedicmindai.in">vedicmindai.in</a> and follow{" "}
        @vedicmindai on YouTube and Instagram.
      </p>
    </div>
  );
}
