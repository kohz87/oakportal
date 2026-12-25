import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { FIELD_DATE_PATTERNS } from "./date-patterns";
import { fieldPlaceholder } from "./field-placeholder";
import { FIELD_CASES } from "./field-look-types";
import { leadingZeroWords } from "./leading-zero-words";
import { printFieldLook } from "./print-field-look";

const look = { date: null, letterCase: null, paragraphs: false };

describe("fieldPlaceholder", () => {
  it("is the plain name, with the look of a date by an example", () => {
    expect(fieldPlaceholder("resolutionDate", null)).toBe("Resolution date");
    expect(["d", "MMMM", "yyyy"].map((date) => fieldPlaceholder("resolutionDate", { ...look, date }))).toEqual(["Resolution date (25)", "Resolution date (December)", "Resolution date (2026)"]);
  });

  it("tells two looks of one date apart whenever they print the example day differently, in the letters it prints in", () => {
    const pattern = fc.constantFrom(...FIELD_DATE_PATTERNS);
    fc.assert(
      fc.property(pattern, pattern, fc.constantFrom(null, ...FIELD_CASES), (one, two, letterCase) => {
        const [first, second] = [one, two].map((date) => fieldPlaceholder("resolutionDate", { ...look, date, letterCase }));
        const printed = [one, two].map((date) => printFieldLook("25 Dec 2026", { ...look, date, letterCase }));
        expect(first === second).toBe(printed[0] === printed[1]);
        expect(first!.toLowerCase()).toContain(formatPatternDate("2026-12-25", one)!.toLowerCase());
        if (letterCase === "upper") expect(first).toBe(first!.toUpperCase());
      }),
    );
  });

  it("with the tooltip no two looks that print differently on any day read the same", () => {
    const says = (date: string) => fieldPlaceholder("resolutionDate", { ...look, date }) + leadingZeroWords({ ...look, date });
    const days = Array.from({ length: 365 }, (_, day) => new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10));
    const prints = new Map(FIELD_DATE_PATTERNS.map((date) => [date, days.map((day) => formatPatternDate(day, date)).join("|")]));
    for (const one of FIELD_DATE_PATTERNS) for (const two of FIELD_DATE_PATTERNS) if (prints.get(one) !== prints.get(two)) expect(says(one), one + " and " + two).not.toBe(says(two));
    expect(["d", "dd", "dd/MM/yyyy", "MMMM"].map((date) => leadingZeroWords({ ...look, date }))).toEqual(["", ", with a leading zero: 05", ", with a leading zero: 05/03/2026", ""]);
    expect(leadingZeroWords(null)).toBe("");
  });
});
