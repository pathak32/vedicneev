import type { Metadata } from "next";

const title = "Delivery Policy";
const description = "How Vedic Neev and VedicMind AI deliver digital products: instant download, nothing shipped.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/delivery-policy" },
  openGraph: { title, description, url: "/delivery-policy" },
  twitter: { title, description },
};

/** Shipping and delivery terms for digital products (PDF courses, booklets and online plans). */
export default function DeliveryPolicyPage() {
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12 md:px-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-4xl">
          Shipping and Delivery Policy
        </h1>
      </header>
      <div className="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-bold prose-a:text-primary">
        <p>
          Everything sold on vedicneev.com is digital: PDF courses, question banks, booklets and online study plans.
          Nothing is shipped, so there are no shipping charges and delivery works the same in every country.
        </p>
        <h2>1. When you receive your purchase</h2>
        <p>
          PDF courses open on a download page as soon as Razorpay confirms your payment, usually within a few
          seconds. Other products appear in your library on the site once the payment is confirmed.
        </p>
        <h2>2. Keeping your download link</h2>
        <p>
          The download page for a PDF course is your proof of purchase. Bookmark it: it keeps working, so you can
          download your files again later.
        </p>
        <h2>3. If something goes wrong</h2>
        <p>
          If your payment went through but you can&rsquo;t see your files, email <strong>admin@vedicmindai.in</strong>{" "}
          with the payment reference from your Razorpay receipt, and we will send your files or sort it out.
        </p>
        <h2>4. Related policies</h2>
        <p>
          See our <a href="/refund-policy">Refund Policy</a>, <a href="/terms">Terms of Service</a> and{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
      </div>
    </article>
  );
}
