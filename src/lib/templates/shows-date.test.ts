import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { showsDate } from "./shows-date";

const day = fc.date({ min: new Date("2001-01-01"), max: new Date("2099-12-31"), noInvalidDate: true }).map((one) => one.toISOString().slice(0, 10));

describe("showsDate", () => {
  it("finds a day in each way of writing it, inside marks too, and no other day", () => {
    fc.assert(
      fc.property(day, day, fc.constantFrom("d MMM yyyy", "dd MMMM yyyy", "do MMMM yyyy", "dddd, d MMMM yyyy", "yyyy-MM-dd", "MMMM d, yyyy"), (one, other, pattern) => {
        const page = "<p>Effective on <b>" + formatPatternDate(one, pattern) + "</b>.</p>";
        expect(showsDate(page, one)).toBe(true);
        expect(showsDate(page, other)).toBe(one === other);
      }),
    );
  });
  it("does not take a part of a longer number for a day", () => {
    expect(showsDate("<p>11 Dec 2026</p>", "2026-12-01")).toBe(false);
    expect(showsDate("<p>1 Dec 2026</p>", "2026-12-01")).toBe(true);
    expect(showsDate("<p>December 2026</p>", "2026-12-01")).toBe(false);
  });
});
