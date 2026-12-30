/**
 * One-month AISSEE 2027 focus (from 30 Dec 2026, exam on 31 Jan 2027).
 *
 * JNVST, RMS and UP Sainik School (UPSS) are hidden from visitors so the
 * site talks only about AISSEE. Nothing is deleted: products, data, past
 * buyers' My Library downloads and payments all keep working.
 *
 * To bring them back: set NEXT_PUBLIC_AISSEE_FOCUS=off in Vercel and
 * redeploy, or change AISSEE_FOCUS_DEFAULT below to false.
 */
const AISSEE_FOCUS_DEFAULT = true;

export const AISSEE_FOCUS_ON: boolean =
  process.env.NEXT_PUBLIC_AISSEE_FOCUS === "off" ? false : AISSEE_FOCUS_DEFAULT;

/** Exam types (Prisma ExamType / TargetExam values) paused during the focus. */
export const PAUSED_EXAMS: readonly string[] = AISSEE_FOCUS_ON ? ["JNVST", "RMS", "UPSS"] : [];

/** Board keys used by /exam-boards/[board] and the homepage tabs. */
export const PAUSED_BOARD_KEYS: readonly string[] = AISSEE_FOCUS_ON ? ["jnvst", "rms", "upsainik"] : [];

export function isExamPaused(exam: string | null | undefined): boolean {
  return Boolean(exam) && PAUSED_EXAMS.includes(String(exam).toUpperCase());
}

export function isBoardPaused(board: string | null | undefined): boolean {
  return Boolean(board) && PAUSED_BOARD_KEYS.includes(String(board).toLowerCase());
}

/** Keeps only the items whose exam isn't paused. */
export function withoutPausedExams<T>(items: readonly T[], getExam: (item: T) => string | null | undefined): T[] {
  return items.filter((item) => !isExamPaused(getExam(item)));
}
