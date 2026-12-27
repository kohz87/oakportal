import { describe, expect, it } from "vitest";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { readTitleOptions } from "@/lib/templates/oak-doc/read-title-options";
import { FIELD_DATE_PATTERNS } from "./date-patterns";
import { printFieldLook } from "./print-field-look";

const look = { date: null, letterCase: null, paragraphs: false };

describe("printFieldLook", () => {
  it("prints a date in every pattern of the list, each of which a Word title can name too", () => {
    expect(new Set(FIELD_DATE_PATTERNS).size).toBe(FIELD_DATE_PATTERNS.length);
    for (const date of FIELD_DATE_PATTERNS) {
      expect(printFieldLook("1 Dec 2026", { ...look, date }), date).toBe(formatPatternDate("2026-12-01", date));
      // A bare year can only come from a date control: a title with nothing but one is no pattern.
      if (/[dM]/.test(date)) expect(readTitleOptions("ZZ date · " + date).dateFormat).toBe(date);
    }
  });

  it("leaves a value that is no date, and puts letters in the case asked for", () => {
    expect(printFieldLook("to be agreed", { ...look, date: "dd/MM/yyyy" })).toBe("to be agreed");
    expect(printFieldLook("Tan Wei Jie", { ...look, letterCase: "upper" })).toBe("TAN WEI JIE");
    expect(printFieldLook("TAN WEI-JIE (ANNE)", { ...look, letterCase: "title" })).toBe("Tan Wei-Jie (Anne)");
    expect(printFieldLook("1 Dec 2026", { ...look, date: "d MMMM yyyy", letterCase: "upper" })).toBe("1 DECEMBER 2026");
  });

  it("prints the words of an effective date as they stand in a sentence, in every date pattern", () => {
    for (const date of FIELD_DATE_PATTERNS) expect("on " + printFieldLook("the date of signing", { ...look, date }, " (the Effective Date)") + " (the Effective Date)").toBe("on the date of signing (the Effective Date)");
  });

  it("does not double a full stop", () => {
    expect(printFieldLook("ZZ Kopi Pte. Ltd.", { ...look, letterCase: "upper" }, ". Next")).toBe("ZZ KOPI PTE. LTD");
    expect(printFieldLook("ZZ Kopi Pte. Ltd.", null, ", which")).toBe("ZZ Kopi Pte. Ltd.");
  });
});
