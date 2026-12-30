/**
 * Adds (or updates) the ₹99 Sainik School mock pack: AISSEE 2027 Class 6,
 * Mock Papers 2 to 5 in one PDF. Paper 1 stays free at
 * /free/sainik-school-class6-free-paper-1.pdf.
 *
 * The PDF ships in the app at private/booklets/, so only buyers (or an admin)
 * can open it, through /api/library/download/<productId>.
 *
 * Running this makes the pack buyable on the live store straight away, since
 * preview and live share one database. Run it only when you want it on sale:
 *   npx tsx apps/web/scripts/add-sainik-mock-pack.mts
 * Safe to run again: it updates the same row (id below) instead of adding a copy.
 */
import fs from "node:fs";
import path from "node:path";

for (const line of fs.readFileSync(path.join(process.cwd(), ".env"), "utf-8").split("\n")) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)="?(.*?)"?$/);
  if (m) process.env[m[1]!] = m[2];
}

import { prisma } from "@vedicneev/db";

const ID = "sainik-mock-pack-class6";

const data = {
  title: {
    en: "Sainik School 2027 Mock Pack, Class 6 (Papers 2 to 5)",
    hi: "सैनिक स्कूल 2027 मॉक पैक, कक्षा 6 (पेपर 2 से 5)",
  },
  description: {
    en: "Four full AISSEE 2027 Class 6 mock papers on the real pattern: 125 questions, 300 marks, 150 minutes each, with answer keys and Vedic shortcuts. Paper 1 is free on the Sainik School 2027 page.",
    hi: "असली पैटर्न पर AISSEE 2027 कक्षा 6 के चार पूरे मॉक पेपर: हर पेपर में 125 प्रश्न, 300 अंक, 150 मिनट, उत्तर कुंजी और वैदिक शॉर्टकट के साथ। पेपर 1 सैनिक स्कूल 2027 पेज पर मुफ़्त है।",
  },
  targetExam: "AISSEE" as const,
  targetClass: "CLASS_6" as const,
  language: null,
  productType: "QUESTION_BOOKLET" as const,
  displayPrice: 299,
  sellingPrice: 99,
  fileUrl: "/booklets/sainik-mock-pack-class6-papers-2-5.pdf",
  previewOutline: [
    "Mock Paper 2: Mathematics, Intelligence, Language, GK",
    "Mock Paper 3: Mathematics, Intelligence, Language, GK",
    "Mock Paper 4: Mathematics, Intelligence, Language, GK",
    "Mock Paper 5: Mathematics, Intelligence, Language, GK",
    "Answer keys with Vedic shortcuts for every paper",
  ],
  isActive: true,
};

async function main() {
  const product = await prisma.product.upsert({ where: { id: ID }, update: data, create: { id: ID, ...data } });
  console.log(`Ready: ${product.id} at ₹${product.sellingPrice}. Buy link: https://www.vedicneev.com/buy/${product.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
