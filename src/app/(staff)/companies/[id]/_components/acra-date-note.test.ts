import { describe, expect, it } from "vitest";
import { acraDateNote } from "./acra-date-note";

describe("acraDateNote", () => {
  it("shows ACRA's date when it differs from the company's, earlier or later", () => {
    expect(acraDateNote(new Date("2026-06-28T00:00:00Z"), "2026-03-15")).toBe("ACRA has 15 Mar 2026");
    expect(acraDateNote(new Date("2026-06-28T00:00:00Z"), "2026-07-01")).toBe("ACRA has 1 Jul 2026");
    expect(acraDateNote(null, "2026-07-01")).toBe("ACRA has 1 Jul 2026");
  });
  it("shows nothing for the same date, na, a blank or no record", () => {
    expect(acraDateNote(new Date("2026-06-28T00:00:00Z"), "2026-06-28")).toBe("");
    expect(acraDateNote(new Date("2026-06-28T00:00:00Z"), "na")).toBe("");
    expect(acraDateNote(new Date("2026-06-28T00:00:00Z"), null)).toBe("");
    expect(acraDateNote(new Date("2026-06-28T00:00:00Z"), undefined)).toBe("");
  });
  // Regression: the UTC day was compared, but the card shows the Singapore day, so a date saved at Singapore midnight read as different.
  it("compares the Singapore day the card shows", () => {
    expect(acraDateNote(new Date("2027-07-30T16:00:00Z"), "2027-07-31")).toBe("");
    expect(acraDateNote(new Date("2027-07-31T00:00:00Z"), "2027-07-31")).toBe("");
  });
  it("reads the company's date given as text too", () => {
    expect(acraDateNote("2026-06-28T00:00:00.000Z", "2026-06-28")).toBe("");
  });
});
