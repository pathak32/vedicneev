import Link from "next/link";

import { Button } from "@vedicneev/ui";
import { AISSEE_EXAM_AT, SAINIK_PAGE_PATH, SAINIK_PACK_PRICE, daysUntilAissee } from "@/lib/marketing/sainikCampaign";

/**
 * Banner for the Sainik School 2027 blog series (in place of the generic
 * store banner): one link to the Sainik School 2027 page, which has the free
 * Paper 1 for Class 6 and Class 9 and the ₹99 Class 6 pack. It goes to the
 * page rather than straight to checkout because a Class 9 reader should not
 * be pushed to a Class 6 pack; the posts' own text links the pack directly.
 */
export function SainikBlogBanner({ lang = "en" }: { lang?: "en" | "hi" }) {
  const hi = lang === "hi";
  return (
    <div className="not-prose my-8 flex flex-col items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold text-foreground">
          {hi ? "सैनिक स्कूल 2027: फ्री पेपर 1 से शुरू करें" : "Sainik School 2027: start with the free Paper 1"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {hi
            ? `Class 6 और Class 9 का पेपर 1 मुफ़्त। Class 6 के mock Papers 2 से 5 सिर्फ़ ₹${SAINIK_PACK_PRICE} में।`
            : `Paper 1 is free for Class 6 and Class 9. Class 6 mock Papers 2 to 5 are just ₹${SAINIK_PACK_PRICE}.`}
        </p>
      </div>
      <Button asChild className="w-full shrink-0 sm:w-auto">
        <Link href={SAINIK_PAGE_PATH}>{hi ? "फ्री पेपर और ₹99 पैक देखें" : "Get the free paper and ₹99 pack"}</Link>
      </Button>
    </div>
  );
}

/** "N days left" line under the date. Pages revalidate hourly, so it stays current. */
export function SainikCountdownLine({ lang = "en" }: { lang?: "en" | "hi" }) {
  const days = daysUntilAissee();
  if (new Date() >= new Date(AISSEE_EXAM_AT)) return null;
  const text =
    lang === "hi"
      ? `AISSEE 2027 (31 जनवरी 2027) में सिर्फ़ ${days} दिन बाकी हैं।`
      : `Only ${days} ${days === 1 ? "day" : "days"} left to AISSEE 2027 (31 January 2027).`;
  return <p className="w-fit rounded-md bg-amber-500/10 px-2 py-1 text-sm font-semibold text-amber-800 dark:text-amber-300">{text}</p>;
}
