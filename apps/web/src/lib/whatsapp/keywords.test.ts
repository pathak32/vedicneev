import { describe, expect, it } from "vitest";

import { SAINIK_REPLY_KEYWORDS, matchedKeyword, sainikClassFromText } from "./keywords";

describe("matchedKeyword", () => {
  it.each([
    ["PAPER", "PAPER"],
    ["paper 9", "PAPER"],
    ["papers please", "PAPER"],
    ["पेपर", "PAPER"],
    ["पेपर भेजो", "PAPER"],
    ["मुझे पेपर चाहिए!", "PAPER"],
    ["SAINIK", "SAINIK"],
    ["Sainik class 9", "SAINIK"],
    ["RMS paper", "RMS"],
    ["sample", "SAMPLE"],
  ])("%s -> %s", (body, keyword) => {
    expect(matchedKeyword(body)).toBe(keyword);
  });

  it.each(["newspaper", "hello", "पेपरवेट"])("%s matches nothing", (body) => {
    expect(matchedKeyword(body)).toBeNull();
  });
});

describe("Sainik reply", () => {
  it("replies to SAINIK and PAPER only", () => {
    expect([...SAINIK_REPLY_KEYWORDS].sort()).toEqual(["PAPER", "SAINIK"]);
  });

  it("picks the class", () => {
    expect(sainikClassFromText("PAPER")).toBe("6");
    expect(sainikClassFromText("paper 9")).toBe("9");
    expect(sainikClassFromText("SAINIK class 9")).toBe("9");
    expect(sainikClassFromText("कक्षा 9 पेपर")).toBe("9");
  });
});
