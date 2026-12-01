import { describe, expect, it } from "vitest";
import { responseAnswerText } from "./response-answer-text";

describe("responseAnswerText", () => {
  it("joins multiple-choice answers instead of counting them as files", () => {
    expect(responseAnswerText(["Accounting", "Tax"], "MULTIPLE_CHOICE")).toBe("Accounting, Tax");
    expect(responseAnswerText(["tax_filing", "annual_return"], "MULTIPLE_CHOICE")).toBe("Tax filing, Annual return");
  });
  it("counts uploaded files", () => {
    expect(responseAnswerText(["f1", "f2"], "FILE_UPLOAD")).toBe("2 files");
    expect(responseAnswerText(["f1"], "FILE_UPLOAD")).toBe("1 file");
  });
  it("shows text, days and masked ID numbers, and nothing for empty values", () => {
    expect(responseAnswerText("Mei Ling Tan", "SHORT_TEXT")).toBe("Mei Ling Tan");
    expect(responseAnswerText("2005-05-12", "SHORT_TEXT")).toBe("12 May 2005");
    expect(responseAnswerText({ masked: "S••••421D" })).toBe("S••••421D");
    expect(responseAnswerText([], "FILE_UPLOAD")).toBe("");
    expect(responseAnswerText(null)).toBe("");
  });
  it("writes a repeating group as one numbered line per entry", () => {
    expect(responseAnswerText([{ name: "A", role: "Director" }, { name: "B", role: "Secretary" }])).toBe("1. Name: A, Role: Director; 2. Name: B, Role: Secretary");
  });
});
