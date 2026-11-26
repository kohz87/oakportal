import { describe, expect, it } from "vitest";
import { responseAnswerText } from "./response-answer-text";

describe("responseAnswerText", () => {
  it("joins multiple-choice answers instead of counting them as files", () => {
    expect(responseAnswerText(["Accounting", "Tax"], "MULTIPLE_CHOICE")).toBe("Accounting, Tax");
  });
  it("counts uploaded files", () => {
    expect(responseAnswerText(["f1", "f2"], "FILE_UPLOAD")).toBe("2 files");
    expect(responseAnswerText(["f1"], "FILE_UPLOAD")).toBe("1 file");
  });
  it("shows text and masked ID numbers, and nothing for empty values", () => {
    expect(responseAnswerText("Mei Ling Tan", "SHORT_TEXT")).toBe("Mei Ling Tan");
    expect(responseAnswerText({ masked: "S••••421D" })).toBe("S••••421D");
    expect(responseAnswerText([], "FILE_UPLOAD")).toBe("");
    expect(responseAnswerText(null)).toBe("");
  });
});
