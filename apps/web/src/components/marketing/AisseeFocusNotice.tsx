import Link from "next/link";
import { Button } from "@vedicneev/ui";

/**
 * Shown on a JNVST / RMS / UP Sainik page while the AISSEE focus month is on
 * (see src/lib/marketing/examFocus.ts), in place of that exam's content.
 */
export function AisseeFocusNotice({ examName }: { examName: string }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <p className="text-xs font-bold uppercase tracking-wider text-amber-600">AISSEE 2027 · 31 January</p>
      <h1 className="mt-2 text-2xl font-bold text-foreground">This month we&apos;re focused on the Sainik School exam</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {examName} practice is paused until the AISSEE 2027 exam on 31 January. Already bought something? It&apos;s still in
        your My Library.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/exam-boards/aissee">See AISSEE 2027 preparation</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/dashboard/library">My Library</Link>
        </Button>
      </div>
    </div>
  );
}
