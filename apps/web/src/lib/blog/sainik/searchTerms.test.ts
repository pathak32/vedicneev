import { describe, expect, it } from "vitest";

import { SAINIK_QUEUE } from "./queue";
import { PUBLISHED_BEFORE_SEARCH_RULE, faqFromMarkdown, searchTermProblems, withoutFaq } from "./searchTerms";

const FAQ_EN = [
  "## Questions parents ask",
  "",
  "### When will the AISSEE admit card come out?",
  "",
  "On the [NTA page](https://exams.nta.nic.in/sainik-school-society/), **expected** in January.",
  "",
  "### What is the Sainik School cut off?",
  "",
  "It changes by school and category.",
  "",
  "### Is there negative marking?",
  "",
  "No.",
  "",
  "## Closing",
  "",
  "Good luck.",
].join("\n");

describe("Sainik search words", () => {
  it("reads FAQ questions and plain answers", () => {
    const faq = faqFromMarkdown(FAQ_EN);
    expect(faq).toHaveLength(3);
    expect(faq[0]).toEqual({ question: "When will the AISSEE admit card come out?", answer: "On the NTA page, expected in January." });
  });

  it("removes the FAQ section and keeps what follows", () => {
    const rest = withoutFaq(FAQ_EN);
    expect(rest).not.toMatch(/Questions parents ask/);
    expect(rest).toMatch(/## Closing/);
  });

  it("passes a post with search words in title, excerpt and FAQ", () => {
    const post = {
      title: "AISSEE Admit Card 2027: Expected Dates",
      excerpt: "The AISSEE admit card 2027 is expected in January, with the city slip before it.",
      content: FAQ_EN,
    };
    expect(searchTermProblems(post, "en")).toEqual([]);
  });

  it("flags a title, excerpt and FAQ without search words", () => {
    const problems = searchTermProblems({ title: "A calm January", excerpt: "Small habits for a calm month.", content: "## Notes\n\nHello." }, "en");
    expect(problems.join(" ")).toMatch(/title does not name/);
    expect(problems.join(" ")).toMatch(/excerpt has no parent search phrase/);
    expect(problems.join(" ")).toMatch(/no "Questions parents ask" section/);
  });

  it("covers every unpublished queued post in English and Hindi", () => {
    const failures = SAINIK_QUEUE.filter((item) => !PUBLISHED_BEFORE_SEARCH_RULE.has(item.slug)).flatMap((item) => [
      ...searchTermProblems(item.en, "en").map((p) => `${item.order} en: ${p}`),
      ...searchTermProblems(item.hi, "hi").map((p) => `${item.order} hi: ${p}`),
    ]);
    expect(failures).toEqual([]);
  });
});
