import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { acraFirstDateText } from "./acra-first-date-text";
import { MONTHS } from "@/lib/time/format-constants";

// ACRA is the source of truth: with an ACRA record, its real date is shown and our stored date is ignored.
describe("acraFirstDateText", () => {
  it("shows ACRA's date, with no note, whatever our stored date is", () => {
    expect(acraFirstDateText(true, "2027-07-31", "Not set")).toBe("31 Jul 2027");
    expect(acraFirstDateText(true, "2027-07-31", "28 Jun 2026")).toBe("31 Jul 2027");
    expect(acraFirstDateText(true, "2026-03-15", "28 Jun 2026")).toBe("15 Mar 2026");
  });

  it("shows NIL when the ACRA record holds null or na", () => {
    expect(acraFirstDateText(true, null, "28 Jun 2026")).toBe("NIL");
    expect(acraFirstDateText(true, undefined, "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "", "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "na", "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "NA", "Not set")).toBe("NIL");
  });

  it("shows NIL for a date that does not exist or is not written as YYYY-MM-DD", () => {
    expect(acraFirstDateText(true, "2027-02-31", "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "2027-02-29", "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "2027-13-01", "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "2027-00-10", "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "31/07/2027", "Not set")).toBe("NIL");
    expect(acraFirstDateText(true, "2027-7-31", "Not set")).toBe("NIL");
  });

  it("accepts a real leap day and a date with spaces around it", () => {
    expect(acraFirstDateText(true, "2028-02-29", "Not set")).toBe("29 Feb 2028");
    expect(acraFirstDateText(true, " 2027-07-31 ", "Not set")).toBe("31 Jul 2027");
  });

  it("shows our stored text, unchanged, when there is no ACRA record", () => {
    expect(acraFirstDateText(false, "2027-07-31", "Not set")).toBe("Not set");
    expect(acraFirstDateText(false, null, "15 Dec 2026")).toBe("15 Dec 2026");
    expect(acraFirstDateText(false, undefined, "Not set")).toBe("Not set");
  });

  // Property: every real day written as YYYY-MM-DD is shown as that day.
  it("shows every real day as that day", () => {
    fc.assert(
      fc.property(fc.date({ min: new Date("1900-01-01T00:00:00Z"), max: new Date("2100-12-31T00:00:00Z"), noInvalidDate: true }), (date) => {
        const iso = date.toISOString().slice(0, 10);
        const expected = date.getUTCDate() + " " + MONTHS[date.getUTCMonth()] + " " + date.getUTCFullYear();
        expect(acraFirstDateText(true, iso, "Not set")).toBe(expected);
      }),
    );
  });

  // Property: with a record, anything that is not a real day reads NIL (never a rolled-over date), and nothing else is added.
  it("gives NIL for every day past the end of its month, and only a date or NIL for any text", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1900, max: 2100 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 99 }), (year, month, over) => {
        const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const day = Math.min(99, last + over);
        expect(acraFirstDateText(true, year + "-" + String(month).padStart(2, "0") + "-" + day, "Not set")).toBe("NIL");
      }),
    );
    fc.assert(
      fc.property(fc.string(), fc.string(), (acra, stored) => {
        expect(acraFirstDateText(true, acra, stored)).toMatch(/^(NIL|\d{1,2} [A-Z][a-z]{2} \d{4})$/);
        expect(acraFirstDateText(false, acra, stored)).toBe(stored);
      }),
    );
  });
});
