import { PrismaClient, type ContentBlockBrand, type ContentBlockCategory } from "@prisma/client";

const prisma = new PrismaClient();

// Batch 6 of the LinkedIn story library: 14 Vedic Mind AI posts, two a day
// from Monday Dec 28, 2026 to Sunday Jan 3, 2027, taken from the reviewed
// doc "Review posts for the week of Dec 28". Several posts are tied to a
// date (the new-year calendar puzzle, the New Year's Eve clock, Happy 2027),
// so unlike batches 1-5 these are created already SCHEDULED for their own
// slot instead of as DRAFTs for the admin "Schedule" spread.
//
// Slots are 9:00 AM and 5:00 PM IST, the same as the admin default. If a slot
// already holds a SCHEDULED post (the Dec 6 spread ends at Dec 28, 9:00 AM),
// the new post moves to 1:00 PM IST that day. Slots already in the past are
// skipped. Re-running is safe: a block whose hookText exists is skipped.
// Every maths example was checked by hand and by script.
interface SeedBlock {
  brand: ContentBlockBrand;
  category: ContentBlockCategory;
  hookText: string;
  bodyContent: string;
  ctaText: string;
  /** IST date and time, YYYY-MM-DD HH:mm. */
  slot: string;
}

const MIND = "VEDIC_MIND" as const;
const COG = "COGNITIVE_MASTERY" as const;
const MATH = "VEDIC_MATH" as const;
const PREP = "EXAM_PREPARATION" as const;

const FALLBACK_TIME = "13:00";

const BLOCKS: SeedBlock[] = [
  // ── Monday, Dec 28 ──────────────────────────────────────────────────
  {
    brand: MIND,
    category: MATH,
    slot: "2026-12-28 09:00",
    hookText: "Square any number ending in 5 in seconds.",
    bodyContent:
      "Take 65².\nMultiply the first digit by the next number up: 6 x 7 = 42.\nThen write 25 after it. Answer: 4225.\nThis is the Vedic sutra Ekadhikena Purvena, \u201cby one more than the one before\u201d.",
    ctaText: "Try 85² in your head, then check.",
  },
  {
    brand: MIND,
    category: PREP,
    slot: "2026-12-28 17:00",
    hookText: "Odd one out.",
    bodyContent: "2, 3, 5, 9, 11. Which number doesn\u2019t belong?\n\nAnswer: 9. All the others are prime numbers.",
    ctaText: "Drop your answer in the comments before you peek.",
  },
  // ── Tuesday, Dec 29 ─────────────────────────────────────────────────
  {
    brand: MIND,
    category: MATH,
    slot: "2026-12-29 09:00",
    hookText: "Multiply by 11 without a calculator.",
    bodyContent:
      "52 x 11: keep the outer digits 5 and 2, and put their sum (7) in the middle. Answer: 572.\n63 x 11 = 6, 6+3, 3 = 693.",
    ctaText: "Now try 72 x 11.",
  },
  {
    brand: MIND,
    category: PREP,
    slot: "2026-12-29 17:00",
    hookText: "A calendar puzzle for the new year.",
    bodyContent:
      "If 1 January 2027 is a Friday, what day is 1 January 2028?\n\n2027 is not a leap year, so it has 1 odd day.",
    ctaText: "Answer: Saturday.",
  },
  // ── Wednesday, Dec 30 ───────────────────────────────────────────────
  {
    brand: MIND,
    category: MATH,
    slot: "2026-12-30 09:00",
    hookText: "Multiply numbers close to 100.",
    bodyContent:
      "97 x 96. Each is short of 100 by 3 and 4.\nCross-subtract: 97 - 4 = 93.\nMultiply the shortfalls: 3 x 4 = 12.\nAnswer: 9312.",
    ctaText: "This is the Nikhilam method.",
  },
  {
    brand: MIND,
    category: PREP,
    slot: "2026-12-30 17:00",
    hookText: "Complete the series.",
    bodyContent: "2, 6, 12, 20, 30, ?\n\nAnswer: 42.",
    ctaText: "Each term is n x (n + 1): 1x2, 2x3, 3x4 and so on.",
  },
  // ── Thursday, Dec 31 ────────────────────────────────────────────────
  {
    brand: MIND,
    category: MATH,
    slot: "2026-12-31 09:00",
    hookText: "Subtract from 1000 instantly.",
    bodyContent:
      "1000 - 387: take each digit from 9, and the last from 10.\n9-3 = 6, 9-8 = 1, 10-7 = 3.\nAnswer: 613.",
    ctaText: "\u201cAll from 9 and the last from 10.\u201d",
  },
  {
    brand: MIND,
    category: PREP,
    slot: "2026-12-31 17:00",
    hookText: "A New Year\u2019s Eve clock question.",
    bodyContent:
      "At 11:30 PM, what is the angle between the clock\u2019s hands?\n\nUse |30H - 5.5M| = |330 - 165|. Answer: 165°.",
    ctaText: "Thirty minutes later, it\u2019s 0° and a new year.",
  },
  // ── Friday, Jan 1 ───────────────────────────────────────────────────
  {
    brand: MIND,
    category: COG,
    slot: "2027-01-01 09:00",
    hookText: "Happy 2027.",
    bodyContent:
      "A fun fact to start the year: 2027 is a prime number. No number from 2 to 45 divides it evenly, and you only need to test up to its square root.",
    ctaText: "Wishing every learner a sharp, curious year ahead.",
  },
  {
    brand: MIND,
    category: COG,
    slot: "2027-01-01 17:00",
    hookText: "A resolution that sticks.",
    bodyContent:
      "Ten minutes of mental maths a day adds up to over 60 hours in a year. Pick one Vedic trick this week and use it daily.",
    ctaText: "Which one will you start with?",
  },
  // ── Saturday, Jan 2 ─────────────────────────────────────────────────
  {
    brand: MIND,
    category: MATH,
    slot: "2027-01-02 09:00",
    hookText: "Vertically and crosswise.",
    bodyContent:
      "23 x 41.\nLeft digits: 2 x 4 = 8.\nCross: 2x1 + 3x4 = 14.\nRight digits: 3 x 1 = 3.",
    ctaText: "Combine 8 | 14 | 3, carrying the 1: 943.",
  },
  {
    brand: MIND,
    category: PREP,
    slot: "2027-01-02 17:00",
    hookText: "Coding and decoding.",
    bodyContent:
      "If CAT is written as 3120 (C = 3, A = 1, T = 20), how is DOG written?",
    ctaText: "Answer: 4157 (D = 4, O = 15, G = 7).",
  },
  // ── Sunday, Jan 3 ───────────────────────────────────────────────────
  {
    brand: MIND,
    category: COG,
    slot: "2027-01-03 09:00",
    hookText: "For parents.",
    bodyContent:
      "When a child finds a faster way to an answer, the subject stops feeling like a wall.",
    ctaText: "Vedic Maths gives them shortcuts they can check for themselves, which builds real confidence.",
  },
  {
    brand: MIND,
    category: COG,
    slot: "2027-01-03 17:00",
    hookText: "Try this week\u2019s tricks.",
    bodyContent:
      "This week we covered squares ending in 5, multiplying by 11, numbers near 100, subtracting from 1000 and vertically and crosswise.",
    ctaText: "Practise them all on VedicMindAI.",
  },
];

const BANNED = /delve|revolution|synerg|paradigm|leverage|testament|beacon|landscape|game.?changer|unlock|journey/i;

function istDate(slot: string): Date {
  const [date, time] = slot.split(" ");
  return new Date(`${date}T${time}:00+05:30`);
}

async function slotTaken(when: Date): Promise<boolean> {
  const hit = await prisma.contentBlock.findFirst({ where: { status: "SCHEDULED", scheduledFor: when } });
  return hit !== null;
}

async function main() {
  console.log(`Seeding ${BLOCKS.length} scheduled story blocks...`);
  const now = Date.now();
  for (const { slot, ...block } of BLOCKS) {
    const all = `${block.hookText} ${block.bodyContent} ${block.ctaText}`;
    if (BANNED.test(all)) throw new Error(`Banned word in: ${block.hookText}`);
    if (all.includes("\u2014")) throw new Error(`Em dash in: ${block.hookText}`);

    const existing = await prisma.contentBlock.findFirst({ where: { hookText: block.hookText } });
    if (existing) {
      console.log(`  skip (exists): ${block.hookText.slice(0, 55)}`);
      continue;
    }

    let scheduledFor = istDate(slot);
    if (await slotTaken(scheduledFor)) {
      const fallback = istDate(`${slot.split(" ")[0]} ${FALLBACK_TIME}`);
      if (await slotTaken(fallback)) {
        console.warn(`  skip (slot ${slot} and ${FALLBACK_TIME} both taken): ${block.hookText.slice(0, 50)}`);
        continue;
      }
      console.log(`  slot ${slot} IST already taken, using ${FALLBACK_TIME} instead`);
      scheduledFor = fallback;
    }
    if (scheduledFor.getTime() <= now) {
      console.warn(`  skip (slot already past): ${block.hookText.slice(0, 50)}`);
      continue;
    }

    await prisma.contentBlock.create({ data: { ...block, status: "SCHEDULED", scheduledFor } });
    console.log(`  scheduled ${scheduledFor.toISOString()} [${block.category}]: ${block.hookText.slice(0, 50)}`);
  }

  const last = await prisma.contentBlock.findFirst({
    where: { status: "SCHEDULED" },
    orderBy: { scheduledFor: "desc" },
    select: { scheduledFor: true },
  });
  const left = await prisma.contentBlock.count({ where: { status: "SCHEDULED" } });
  console.log(`Done. ${left} post(s) now queued; the last one is at ${last?.scheduledFor?.toISOString() ?? "n/a"}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
