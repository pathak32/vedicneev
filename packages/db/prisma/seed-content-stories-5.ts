import { PrismaClient, type ContentBlockBrand, type ContentBlockCategory } from "@prisma/client";

const prisma = new PrismaClient();

// Batch 5 of the LinkedIn story library (42 posts, three more weeks at two a
// day). Same rules as batches 1-4: illustrations framed as "Imagine..." or
// addressed to the reader, opinions stated as opinions, product statements
// limited to behaviour that exists, every maths example checked by hand.
// Lint rejects banned buzzwords and em dashes before anything is written.
interface SeedBlock {
  brand: ContentBlockBrand;
  category: ContentBlockCategory;
  hookText: string;
  bodyContent: string;
  ctaText: string;
}

const NEEV = "VEDIC_NEEV" as const;
const MIND = "VEDIC_MIND" as const;
const AUTO = "INSTITUTIONAL_AUTOMATION" as const;
const COG = "COGNITIVE_MASTERY" as const;
const MATH = "VEDIC_MATH" as const;
const PREP = "EXAM_PREPARATION" as const;

const BLOCKS: SeedBlock[] = [
  // ── VedicNeev: institute operations ─────────────────────────────────
  {
    brand: NEEV,
    category: AUTO,
    hookText: "The Sunday-night spreadsheet.",
    bodyContent:
      "Imagine the owner of a coaching institute, laptop open at 10 PM on a Sunday. Three tabs: attendance, test marks, fee dues. Copy this, paste that, check the totals twice.\n\nNone of it is hard. All of it is tiring. And it eats the one evening a week that could have gone to the family, or to thinking about next month.\n\nIf a task shows up every Sunday, it is not a chore. It is a system waiting to be built.",
    ctaText: "What does your Sunday-night work look like?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "Parents do not read reports. They read one line.",
    bodyContent:
      "A report with twelve columns is built for the institute. A parent opening it on a phone is looking for one thing: is my child getting better?\n\nA small arrow, up or down, next to the last three scores answers that faster than any table.\n\nThis is only my opinion, but a good report should be judged by how fast a tired parent finds the one line they came for.",
    ctaText: "If you could show a parent just one number, which would it be?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "A rank list tells you who won. A band list tells you who to call.",
    bodyContent:
      "Imagine a batch of 80 students. Rank 41 and rank 43 are, for every practical purpose, the same child on a different day.\n\nNow group them: comfortable, steady, needs a conversation. Suddenly a teacher knows where to spend Thursday evening.\n\nRanks are good for certificates. Bands are good for teaching.",
    ctaText: "Do you share ranks, bands, or both with your students?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "If you collect it, use it.",
    bodyContent:
      "Look at your admission form. Parent's occupation, three phone numbers, previous school, blood group, hobbies.\n\nFor each field, ask one question: what will we do with this?\n\nIf there is no answer, drop the field. Shorter forms get filled faster and filled more honestly. And a record nobody uses is just clutter sitting in a cupboard.",
    ctaText: "Which field on your form has never been used by anyone?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "A WhatsApp group is not a database.",
    bodyContent:
      "Imagine the important notice: exam on Saturday, bring the admit card. It is posted at 4 PM. By 4:30 it is buried under 'Thank you sir' and good-morning images.\n\nGroups are brilliant for talking. They are poor at remembering.\n\nKeep the conversation in the group. Keep the facts, dates, marks and contacts, somewhere you can search.",
    ctaText: "How do you stop a notice from getting buried in your parent groups?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "Who is allowed to change a mark?",
    bodyContent:
      "It is a question every institute should be able to answer in one sentence.\n\nMarks do get corrected, and that is fine. What matters is that a correction leaves a trace: what it was, what it became, who changed it, and when.\n\nWhen a parent asks why a score moved, 'let me check the record' is a much better answer than 'I don't remember'.",
    ctaText: "Can your team see who changed a mark, and when?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "Three questions before you buy any software for your institute.",
    bodyContent:
      "1. Who will use it on day one, and can they do it without training?\n\n2. What does it replace? If it only adds one more screen to check, it is more work, not less.\n\n3. If I leave, can I take my data with me?\n\nA tool that cannot answer these in plain words is worth a second look.",
    ctaText: "What would you add as a fourth question?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "The first sign is not a bad mark. It is a missed Tuesday.",
    bodyContent:
      "By the time a student's scores drop, the decision to drift away has usually been made.\n\nAttendance moves first. Two missed classes, then a late arrival, then a quiet week.\n\nImagine a teacher who gets one gentle nudge: these three students have missed two classes in a row. A phone call that same day can change the month.",
    ctaText: "How early does your institute notice when a student starts to slip?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "A ten-minute weekly review beats a four-hour monthly one.",
    bodyContent:
      "Monthly reviews tend to turn into archaeology. Everything has piled up and nobody remembers why.\n\nTry three numbers, every Monday, ten minutes: tests held last week, average attendance, students who need a call.\n\nSmall, regular, a little boring. Exactly the kind of habit that keeps an institute healthy.",
    ctaText: "Which three numbers would you track every Monday?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "Setting up a new batch: a one-afternoon checklist.",
    bodyContent:
      "1. A student list with roll numbers that never repeat.\n\n2. Parent phone numbers, checked by calling one of them.\n\n3. The answer key for the first test, written down before the test.\n\n4. One practice sheet, to see how the process runs before the real thing.\n\nGet these four right and the first month is calm.",
    ctaText: "What would you add to this checklist?",
  },
  {
    brand: NEEV,
    category: AUTO,
    hookText: "Ask parents for feedback with three questions, not thirty.",
    bodyContent:
      "A long survey gets ignored. Three questions get answered:\n\n1. What has your child enjoyed most?\n2. What has been hardest for them?\n3. What is one thing we should change?\n\nSend it after a month, not a year. The answers will be short, honest and more useful than any brochure.",
    ctaText: "When did you last ask parents what they would change?",
  },

  // ── VedicNeev: exam preparation ─────────────────────────────────────
  {
    brand: NEEV,
    category: PREP,
    hookText: "Do the time maths before the exam, not during it.",
    bodyContent:
      "Imagine a paper with 80 questions in 2 hours. Keep 10 minutes for checking. That leaves 110 minutes, or 6,600 seconds, for 80 questions.\n\nAbout 80 seconds each.\n\nNow a child knows what 'I am spending too long' feels like: past two minutes on one question, move on. Check the real paper's numbers and do this sum once.",
    ctaText: "How many seconds per question does your student have in their target paper?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "Elimination is half of multiple choice.",
    bodyContent:
      "Imagine four options, and a child who has no idea. A blind guess gives a one-in-four chance.\n\nBut if two options are clearly impossible, say a negative answer for a length, or a number far too big, the chance becomes one in two.\n\nTeach children to cross out before they choose. Two seconds of crossing out can be worth a mark.",
    ctaText: "Which wrong options do your students find easiest to rule out?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "The unit trap.",
    bodyContent:
      "Imagine a question: a rope is 2.5 m long and is cut into pieces of 50 cm. How many pieces?\n\nA child who divides 2.5 by 50 gets nonsense. A child who first writes 250 cm gets 250 / 50 = 5.\n\nBefore any calculation, underline the units. If they do not match, convert first.",
    ctaText: "What is the most common unit mix-up you see?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "Draw it. Even badly.",
    bodyContent:
      "Imagine a question: a tank is three-quarters full. After 20 litres are used it is half full. How much does it hold when full?\n\nDraw a box, cut it into four parts, shade three. Half is two parts. So 20 litres is one part, and the whole tank is 4 x 20 = 80 litres.\n\nA rough sketch turns a wordy question into something you can see.",
    ctaText: "Do your students draw before they calculate?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "A timetable a ten-year-old will actually follow.",
    bodyContent:
      "A plan with six subjects a day looks great on the wall and lasts four days.\n\nWhat tends to survive: short blocks of 25 to 30 minutes, one harder subject paired with an easier one, a fixed time every day, and one day a week with no plan at all.\n\nA modest timetable that is followed beats a perfect one that is abandoned.",
    ctaText: "What does a good study day look like for your child?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "Read a passage twice, but for different reasons.",
    bodyContent:
      "The first read is for the gist: who, what, why. No pencil, no stopping.\n\nThe second read comes after a look at the questions. Now the child reads with a purpose, hunting for the lines that answer them.\n\nReading once and answering from memory is slower in the end, because the child keeps going back to the passage anyway.",
    ctaText: "How do your students approach a reading passage?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "Some hard-looking questions are two easy ones.",
    bodyContent:
      "Imagine: what is 25% of 80% of 200?\n\nIt looks scary. Take it one piece at a time. 80% of 200 is 160. A quarter of 160 is 40.\n\nWhen a question looks long, cut it where the words change. Each piece is usually something the child already knows.",
    ctaText: "What is a question your students freeze on at first sight?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "Language marks count the same as maths marks.",
    bodyContent:
      "Maths and reasoning get most of the practice time because they feel like the real preparation.\n\nBut in papers that include a language section, those marks are worth exactly what any other marks are worth.\n\nTwenty minutes of reading a day, and a few comprehension questions, is often the cheapest improvement available.",
    ctaText: "How much of your child's week goes to language practice?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "The last 24 hours before an entrance exam.",
    bodyContent:
      "Not the time for new topics. A child who learns something new the night before mostly learns that they do not know it yet.\n\nInstead: pack the bag together, check the admit card and the route, revise a one-page list of formulas and tricks, and go to bed on time.\n\nA rested child with a familiar plan will usually do better than a tired one with extra facts.",
    ctaText: "What is on your last-night checklist?",
  },
  {
    brand: NEEV,
    category: PREP,
    hookText: "Number series: look at the gaps, then the gaps between the gaps.",
    bodyContent:
      "Imagine the series 2, 6, 12, 20, ?\n\nThe gaps are 4, 6, 8. Those gaps grow by 2, so the next gap is 10, and the answer is 30.\n\nWhen a series does not look simple, write the differences underneath. If those are not simple either, write the differences of the differences.",
    ctaText: "Try this one: 3, 4, 7, 12, 19, ?",
  },

  // ── Vedic Mind AI: cognitive mastery ────────────────────────────────
  {
    brand: MIND,
    category: COG,
    hookText: "Curiosity is a habit before it is a trait.",
    bodyContent:
      "Some children seem born curious. Most become curious because someone around them keeps asking questions out loud.\n\nTry one 'what if' a day at dinner. What if there were no zero? What if a day had 20 hours?\n\nThere are no right answers. The point is to show that wondering is a normal thing to do.",
    ctaText: "What is the best 'what if' your child has asked?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "'I don't know' is the start of a sentence.",
    bodyContent:
      "When a child says it, try adding one word: 'I don't know yet.' Then ask: what is the first thing you do know?\n\nIt sounds tiny. But it moves the child from a closed door to a first step.\n\nA child who learns to say 'yet' tends to keep trying a little longer than one who does not.",
    ctaText: "How do you respond when your child says 'I don't know'?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "Comparison is a bad coach.",
    bodyContent:
      "Imagine hearing: 'Look at Rohan, he has already finished.' The child hears one thing: you are behind.\n\nWhat they need to hear is: you are further along than last month.\n\nThe only fair comparison is with the same child at an earlier date. That is the one that shows progress without shame.",
    ctaText: "What is one thing your child does better this month than last?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "The child who erases everything.",
    bodyContent:
      "Imagine a child who writes a line, erases it, writes it again, erases it again, and the page is grey.\n\nUsually this is not about the answer. It is a fear of being wrong, even for a second.\n\nTry rough work on a separate sheet where mess is allowed. Slowly the child learns that a first attempt is allowed to be ugly.",
    ctaText: "Does your child have a place where messy work is welcome?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "Routine beats motivation.",
    bodyContent:
      "Motivation is a mood. It shows up on good days and disappears on tired ones.\n\nA routine does not need a mood. Same table, same time, same twenty minutes, even on days when nothing feels exciting.\n\nAfter a few weeks, sitting down stops being a decision. And a decision you do not have to make each day is one fewer fight.",
    ctaText: "What time of day works best for your child to study?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "Three things to try before asking for help.",
    bodyContent:
      "Teach a child a short stuck list:\n\n1. Read the question again, slowly.\n2. Draw it, or write down what you know.\n3. Try it with smaller numbers.\n\nThen ask for help. The child still gets the help, but arrives with a clearer question, and has practised the habit that matters most: not freezing.",
    ctaText: "What would you add to a child's stuck list?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "The first five seconds after a mistake.",
    bodyContent:
      "A child shows a wrong answer. In the next five seconds, they decide whether mistakes are safe to show.\n\nA sigh says no. A curious 'interesting, how did you get this?' says yes.\n\nThe child who shows mistakes openly gets corrected early. The one who hides them gets surprised later.",
    ctaText: "What is your usual first reaction to a wrong answer?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "Four games that quietly train a ten-year-old's thinking.",
    bodyContent:
      "No screens, no worksheets:\n\n1. Twenty questions: sharpens yes and no reasoning.\n2. Dominoes: matching and counting.\n3. Cards: make 10 from any two or three cards. Mental arithmetic in disguise.\n4. Chess or draughts: thinking one move ahead.\n\nAll four ask a child to plan before acting. That is a skill papers reward as well.",
    ctaText: "Which game does your family play most?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "Show the steps, even when you can do it in your head.",
    bodyContent:
      "A child who can solve it mentally often writes only the answer. When it is wrong, nobody can find where.\n\nWriting two or three lines of steps feels slow at first. But it makes errors visible, and a visible error is half fixed.\n\nSpeed in the head is a fine skill. Steps on paper are the safety net.",
    ctaText: "Does your child write the steps or only the answers?",
  },
  {
    brand: MIND,
    category: COG,
    hookText: "A ten-minute walk is not a break from studying.",
    bodyContent:
      "Some children think better on their feet. If your child is stuck on a problem, try moving: a walk around the block, a few stairs, a stretch.\n\nIt will not work for everyone. But it is worth watching: does the stuck question feel easier on the way back?\n\nIt costs ten minutes and nothing else. Worth testing once.",
    ctaText: "Does your child think better sitting or moving?",
  },

  // ── Vedic Mind AI: Vedic maths (these become image cards) ───────────
  {
    brand: MIND,
    category: MATH,
    hookText: "Is it divisible by 9? Add the digits.",
    bodyContent:
      "If the digits add up to a multiple of 9, the number divides by 9.\n4,725: 4 + 7 + 2 + 5 = 18. Yes. (4,725 / 9 = 525)\n5,314: 5 + 3 + 1 + 4 = 13. No.\n\nTakes about three seconds.",
    ctaText: "Is 6,138 divisible by 9?",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Divisible by 11? Alternate the signs.",
    bodyContent:
      "From the right, add and subtract the digits in turn. A result of 0 or a multiple of 11 means yes.\n2,728: 8 - 2 + 7 - 2 = 11. Yes. (2,728 / 11 = 248)\n1,331: 1 - 3 + 3 - 1 = 0. Yes.\n\nNo long division needed.",
    ctaText: "Is 3,619 divisible by 11?",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Multiply any two-digit number by 101: write it twice.",
    bodyContent:
      "47 x 101 = 4,747\n83 x 101 = 8,383\n\nWhy it works: 101 is 100 + 1. The number shifts two places, then is added once more beside itself. With two digits the copies never overlap, so there is nothing to carry.",
    ctaText: "Try 68 x 101.",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Multiply by 15: ten times, plus half of that.",
    bodyContent:
      "24 x 15: 240 + 120 = 360\n38 x 15: 380 + 190 = 570\n\n15 is 10 + 5, and 5 is half of 10. Take ten times the number, then add half of it.",
    ctaText: "Try 26 x 15.",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Add 98 or 99 without carrying.",
    bodyContent:
      "Round up to 100, then take the extra back.\n456 + 99 = 456 + 100 - 1 = 555\n237 + 98 = 237 + 100 - 2 = 335\n\nAdding 100 is easy. Taking back 1 or 2 is easier than carrying.",
    ctaText: "Try 348 + 99.",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Square a number ending in 9: go one up, then come back.",
    bodyContent:
      "49 squared = 50 squared - 2 x 50 + 1 = 2,500 - 100 + 1 = 2,401\n39 squared = 1,600 - 80 + 1 = 1,521\n\nRule: for one below a round number n, the square is n squared - 2n + 1.",
    ctaText: "Try 29 squared.",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "53 x 47 in five seconds.",
    bodyContent:
      "Both numbers sit 3 away from 50, one above and one below.\n53 x 47 = 50 squared - 3 squared = 2,500 - 9 = 2,491\n62 x 58 = 3,600 - 4 = 3,596\n\nWorks whenever two numbers are the same distance either side of a round number.",
    ctaText: "Try 64 x 56.",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Eighths as percentages: learn one, get four.",
    bodyContent:
      "1/8 = 12.5% (half of 25%)\n3/8 = 3 x 12.5 = 37.5%\n5/8 = 5 x 12.5 = 62.5%\n7/8 = 7 x 12.5 = 87.5%\n\nFour fractions, one fact.",
    ctaText: "What is 3/8 of 160?",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Multiply by 50: halve it, then add two zeros.",
    bodyContent:
      "36 x 50: half of 36 is 18, so 1,800\n74 x 50: half of 74 is 37, so 3,700\n\n50 is half of 100. Odd numbers work too: 35 x 50, half is 17.5, so 1,750.",
    ctaText: "Try 46 x 50.",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "Multiply two numbers between 10 and 20 in one line.",
    bodyContent:
      "Add the units digit of one number to the other, put a zero after it, then add the product of the two units digits.\n12 x 13: 12 + 3 = 15, so 150, plus 2 x 3 = 6. Total 156.\n14 x 17: 14 + 7 = 21, so 210, plus 4 x 7 = 28. Total 238.",
    ctaText: "Try 16 x 13.",
  },
  {
    brand: MIND,
    category: MATH,
    hookText: "503 - 297: round first, fix after.",
    bodyContent:
      "Make the awkward number round, then adjust.\n503 - 297 = 503 - 300 + 3 = 206\n812 - 395 = 812 - 400 + 5 = 417\n\nTwo easy steps beat one hard one.",
    ctaText: "Try 604 - 298.",
  },
];

const BANNED = /delve|revolution|synerg|paradigm|leverage|testament|beacon|landscape|game.?changer|unlock|journey/i;

async function main() {
  console.log(`Seeding ${BLOCKS.length} story blocks...`);
  for (const block of BLOCKS) {
    const all = `${block.hookText} ${block.bodyContent} ${block.ctaText}`;
    if (BANNED.test(all)) throw new Error(`Banned word in: ${block.hookText}`);
    if (all.includes("—")) throw new Error(`Em dash in: ${block.hookText}`);

    const existing = await prisma.contentBlock.findFirst({ where: { hookText: block.hookText } });
    if (existing) {
      console.log(`  skip: ${block.hookText.slice(0, 55)}`);
      continue;
    }
    await prisma.contentBlock.create({ data: block });
    console.log(`  created [${block.brand}/${block.category}]: ${block.hookText.slice(0, 50)}`);
  }
  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
