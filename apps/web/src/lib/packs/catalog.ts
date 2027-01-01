/**
 * Dollar-priced PDF courses sold from YouTube descriptions (Vedic Maths
 * Visuals and VedicMind). Kept in code, not in the Product table, so they
 * need no database change: prices are the ones Hitesh approved on Jan 1 2027.
 *
 * The PDFs themselves live in Supabase Storage, bucket COURSE_PDF_BUCKET,
 * folder COURSE_PDF_FOLDER, never in this (public) repository. A course can
 * only be bought once every one of its files is in that folder.
 */

export const COURSE_PDF_BUCKET = "study-notes";
export const COURSE_PDF_FOLDER = "course-pdfs";

export interface CourseFile {
  /** Object name inside COURSE_PDF_FOLDER. */
  objectName: string;
  /** What the buyer sees on the download page. */
  label: string;
  pages: number;
}

export interface CoursePack {
  slug: string;
  title: string;
  shortTitle: string;
  blurb: string;
  /** Price charged, in US cents. */
  priceCents: number;
  /** Struck-through "was" price, in US cents. */
  listPriceCents: number;
  highlights: string[];
  files: CourseFile[];
}

const MATHS_FILES: CourseFile[] = [
  { objectName: "vedic-maths-course.pdf", label: "The Complete Vedic Maths Course", pages: 119 },
  { objectName: "vedic-maths-course-answers.pdf", label: "Vedic Maths Course: Answer Book", pages: 82 },
];
const REASONING_FILES: CourseFile[] = [
  { objectName: "reasoning-course.pdf", label: "The Complete Reasoning Course", pages: 102 },
  { objectName: "reasoning-course-answers.pdf", label: "Reasoning Course: Answer Book", pages: 66 },
];
const APTITUDE_FILES: CourseFile[] = [
  { objectName: "aptitude-course.pdf", label: "The Complete Aptitude Course", pages: 101 },
  { objectName: "aptitude-course-answers.pdf", label: "Aptitude Course: Answer Book", pages: 64 },
];

export const COURSE_PACKS: CoursePack[] = [
  {
    slug: "vedic-maths-course",
    title: "The Complete Vedic Maths Course",
    shortTitle: "Vedic Maths Course",
    blurb: "The 16 sutras and the main Vedic maths tricks, taught step by step, with a separate answer book.",
    priceCents: 1699,
    listPriceCents: 3999,
    highlights: [
      "22 chapters, 119 pages",
      "7 to 10 worked examples in every chapter",
      "Practice questions for every chapter",
      "82-page answer book with full working",
    ],
    files: MATHS_FILES,
  },
  {
    slug: "reasoning-course",
    title: "The Complete Reasoning Course",
    shortTitle: "Reasoning Course",
    blurb: "Series, codes, blood relations, directions, arrangements, logic and more, worked step by step.",
    priceCents: 1699,
    listPriceCents: 3999,
    highlights: [
      "20 chapters, 102 pages",
      "7 to 10 worked examples in every chapter",
      "Practice questions for every chapter",
      "66-page answer book with full working",
    ],
    files: REASONING_FILES,
  },
  {
    slug: "aptitude-course",
    title: "The Complete Aptitude Course",
    shortTitle: "Aptitude Course",
    blurb: "Percentages, ratios, profit and loss, interest, time and work, speed, mixtures, counting and data.",
    priceCents: 1699,
    listPriceCents: 3999,
    highlights: [
      "20 chapters, 101 pages",
      "7 to 10 worked examples in every chapter",
      "Practice questions for every chapter",
      "64-page answer book with full working",
    ],
    files: APTITUDE_FILES,
  },
  {
    slug: "all-three-courses",
    title: "All 3 Courses: Vedic Maths, Reasoning and Aptitude",
    shortTitle: "All 3 Courses",
    blurb: "The complete Vedic Maths, Reasoning and Aptitude courses together, with all three answer books.",
    priceCents: 3999,
    listPriceCents: 9999,
    highlights: [
      "62 chapters across 3 courses",
      "322 pages of lessons and worked examples",
      "212 pages of answer books",
      "Six PDFs, yours to keep",
    ],
    files: [...MATHS_FILES, ...REASONING_FILES, ...APTITUDE_FILES],
  },
];

export function getCoursePack(slug: string): CoursePack | null {
  return COURSE_PACKS.find((p) => p.slug === slug) ?? null;
}

/** "$16.99" from 1699. */
export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/** Whole-number percent off the list price, e.g. 58 for $16.99 from $39.99. */
export function percentOff(pack: Pick<CoursePack, "priceCents" | "listPriceCents">): number {
  return Math.round((1 - pack.priceCents / pack.listPriceCents) * 100);
}

/** Storage object path for a file, inside COURSE_PDF_BUCKET. */
export function courseFilePath(file: CourseFile): string {
  return `${COURSE_PDF_FOLDER}/${file.objectName}`;
}
