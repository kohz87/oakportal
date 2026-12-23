import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { FIELD_DATE_PATTERNS } from "./date-patterns";
import { isFieldDatePattern } from "./is-field-date-pattern";

const PRINTS: Record<string, string> = { yyyy: "2026", yy: "26", MMMM: "December", MMM: "Dec", MM: "12", M: "12", dddd: "Tuesday", ddd: "Tue", do: "1st", dd: "01", d: "1" };

describe("the date patterns a field can have", () => {
  it("are those of the list, and any other made of the same parts, each printed part by part", () => {
    for (const pattern of FIELD_DATE_PATTERNS) expect([pattern, isFieldDatePattern(pattern)]).toEqual([pattern, true]);
    const part = fc.constantFrom(...Object.keys(PRINTS));
    fc.assert(fc.property(part, fc.array(fc.tuple(fc.constantFrom(" ", ", ", ".", "/", "-", " – ", " ("), part), { maxLength: 4 }), (first, rest) => {
      const pattern = first + rest.flat().join("");
      expect(isFieldDatePattern(pattern)).toBe(true);
      expect(formatPatternDate("2026-12-01", pattern)).toBe(PRINTS[first] + rest.map(([sign, one]) => sign + PRINTS[one]).join(""));
    }));
  });

  it("are nothing else: no wording, no quotes, no hours, no part Word has not, nothing without a part", () => {
    for (const other of ["", " ", ",", "d 'day of' MMMM", "d day MMMM", "HH:mm", "ddddd", "yyy", "MMMMM", "DD/MM/YYYY", "d MMMM yyyy ", "d;MMMM", "d<b>", "d\nM", "d ".repeat(30) + "d", null, 3, {}]) expect([other, isFieldDatePattern(other)]).toEqual([other, false]);
  });
});
