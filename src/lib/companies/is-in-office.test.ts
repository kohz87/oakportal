import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isInOffice } from "./is-in-office";

const day = (text: string) => new Date(text + "T00:00:00Z");
const term = (from: string | null, to: string | null, isCurrent = true) => ({ appointmentDate: from ? day(from) : null, cessationDate: to ? day(to) : null, isCurrent });

describe("isInOffice", () => {
  it.each([
    ["2027-02-27", false],
    ["2027-02-28", true],
    ["2027-03-01", true],
  ])("somebody appointed on 28 Feb 2027 is in office on %s: %s", (on, expected) => {
    expect(isInOffice(term("2027-02-28", null), day(on))).toBe(expected);
  });

  it.each([
    ["2027-03-30", true],
    ["2027-03-31", false],
    ["2027-04-01", false],
  ])("somebody who leaves on 31 Mar 2027 is in office on %s: %s, whatever the stored flag says", (on, expected) => {
    expect(isInOffice(term("2020-01-01", "2027-03-31", false), day(on))).toBe(expected);
    expect(isInOffice(term("2020-01-01", "2027-03-31", true), day(on))).toBe(expected);
  });

  it("believes the flag when no day of leaving is recorded", () => {
    expect(isInOffice(term(null, null, true), day("2026-12-25"))).toBe(true);
    expect(isInOffice(term(null, null, false), day("2026-12-25"))).toBe(false);
  });

  it("is one unbroken stretch: from the appointment day until the day before the cessation day", () => {
    const days = fc.integer({ min: 0, max: 400 });
    const at = (offset: number) => new Date(Date.UTC(2026, 0, 1 + offset));
    fc.assert(
      fc.property(fc.option(days, { nil: null }), days, fc.boolean(), days, (from, to, isCurrent, on) => {
        const officer = { appointmentDate: from === null ? null : at(from), cessationDate: at(to), isCurrent };
        expect(isInOffice(officer, at(on))).toBe((from ?? -1) <= on && on < to);
      }),
    );
  });
});
