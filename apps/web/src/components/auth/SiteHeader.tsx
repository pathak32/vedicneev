"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@vedicneev/ui";
import { ChevronDown, GraduationCap, Sparkles } from "lucide-react";

import { useActiveStudent } from "@/lib/auth/ActiveStudentContext";
import { selectActiveAccount, useAuthStore } from "@/lib/auth/useAuthStore";
import { vedicMindAiUrl } from "@/lib/ecosystem/vedicMindAi";
import { useT } from "@/lib/i18n/useT";
import { institutePartnerUrl } from "@/lib/institute/instituteUrl";
import { readInstitutePartnerFlagFromDocument } from "@/lib/institute/partnerFlag";
import { BOARD_DATA, type BoardType } from "@/lib/marketing/examBoards";
import { COMING_SOON_BOARD_DATA, type ComingSoonBoardType } from "@/lib/marketing/comingSoonBoards";
import { ExamDropdown } from "./ExamDropdown";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { PhoneAuthModal } from "./PhoneAuthModal";
import { StudentSwitcherDropdown } from "./StudentSwitcherDropdown";
import { isBoardPaused } from "@/lib/marketing/examFocus";

/** Single "Active Exam Boards" dropdown replacing the three unclickable board pills — each item routes to that board's dedicated pattern/eligibility/marking-scheme page. */
function ExamBoardsMenu() {
  const t = useT();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-1.5">
          <GraduationCap className="h-3.5 w-3.5" />
          {t("navActiveExamBoards")}
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>{t("navActiveExamBoards")}</DropdownMenuLabel>
        {(Object.keys(BOARD_DATA) as BoardType[]).filter((boardKey) => !isBoardPaused(boardKey)).map((boardKey) => (
          <DropdownMenuItem key={boardKey} asChild>
            <Link href={`/exam-boards/${boardKey}`}>{t(BOARD_DATA[boardKey].nameKey)}</Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuLabel>Syllabus · Coming Soon</DropdownMenuLabel>
        {(Object.keys(COMING_SOON_BOARD_DATA) as ComingSoonBoardType[]).filter((boardKey) => !isBoardPaused(boardKey)).map((boardKey) => (
          <DropdownMenuItem key={boardKey} asChild>
            <Link href={`/exam-boards/${boardKey}`}>{COMING_SOON_BOARD_DATA[boardKey].name}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// The minimal new-visitor funnel (/start, /login, /onboarding) is
// deliberately a single uncluttered screen at a time — this header's nav
// links, language switcher, and exam-board dropdown are exactly the "too
// many options" this funnel exists to avoid. /login is included (even
// though it's shared with sibling products like typingtest's own sign-in)
// per product decision: a clean sign-in screen matters more there than
// header consistency with the rest of the site — see LoginPageContent's
// own WizardTheme wrapper in app/login/page.tsx.
const HEADER_HIDDEN_PREFIXES = ["/start", "/login", "/onboarding"];

export function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { hasHydrated, isAuthenticated } = useActiveStudent();
  const [authOpen, setAuthOpen] = useState(false);
  // Read once on mount rather than via useState's lazy initializer — this
  // runs during SSR too (where `document` doesn't exist), and
  // readInstitutePartnerFlagFromDocument already returns false in that
  // case, so starting at false and correcting on mount avoids a
  // hydration-mismatch warning instead of risking one.
  const [isInstitutePartner, setIsInstitutePartner] = useState(false);
  useEffect(() => {
    setIsInstitutePartner(readInstitutePartnerFlagFromDocument());
  }, []);
  const t = useT();

  if (HEADER_HIDDEN_PREFIXES.some((prefix) => pathname?.startsWith(prefix))) return null;

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur md:px-8">
      <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-foreground">
        <Sparkles className="h-5 w-5 text-primary" />
        Vedic Neev
      </Link>

      <nav className="hidden items-center gap-5 text-sm font-medium text-muted-foreground md:flex">
        <Link href="/sprints" className="hover:text-foreground">
          {t("navScholarshipSprints")}
        </Link>
        <Link href="/store" className="hover:text-foreground">
          {t("navStore")}
        </Link>
        <Link href="/#exam-boards" className="hover:text-foreground">
          {t("navMockSeries")}
        </Link>
        <Link href="/practice" className="hover:text-foreground">
          {t("navFreePractice")}
        </Link>
        <a
          href={vedicMindAiUrl("/", "header_nav")}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-foreground"
        >
          {t("navVedicMindAi")}
        </a>
        {isInstitutePartner ? (
          <a
            href={institutePartnerUrl("/dashboard", "header_nav")}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            {t("navForInstitutes")}
          </a>
        ) : (
          <Link href="/for-institutes" className="hover:text-foreground">
            {t("navForInstitutes")}
          </Link>
        )}
        {isAuthenticated ? (
          <Link href="/dashboard" className="hover:text-foreground">
            {t("navDashboard")}
          </Link>
        ) : null}
        {isAuthenticated ? <ExamDropdown /> : null}
        {isAuthenticated ? (
          <Link href="/parent" className="hover:text-foreground">
            {t("navParent")}
          </Link>
        ) : null}
      </nav>

      <div className="flex items-center gap-2.5">
        <LanguageSwitcher />
        <ExamBoardsMenu />
        <Link
          href="/sprints"
          className="hidden items-center gap-1 rounded-xl border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-extrabold text-primary hover:bg-primary/10 lg:flex"
        >
          <Sparkles className="h-3.5 w-3.5" /> {t("navWeeklyScholarship")}
        </Link>

        {hasHydrated ? (
          isAuthenticated ? (
            <StudentSwitcherDropdown />
          ) : (
            <Button type="button" onClick={() => setAuthOpen(true)}>
              {t("navSignIn")}
            </Button>
          )
        ) : null}
      </div>

      <PhoneAuthModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        onAuthenticated={() => {
          // Read the store directly — the store already committed the sign-in
          // synchronously, but this component's own hook values haven't
          // re-rendered yet in this same event-handler tick.
          const account = selectActiveAccount(useAuthStore.getState());
          if (!account || account.students.length === 0) router.push("/onboarding");
        }}
      />
    </header>
  );
}
