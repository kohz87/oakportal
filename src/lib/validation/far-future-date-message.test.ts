import { describe, expect, it } from "vitest";
import { farFutureDateMessage } from "./far-future-date-message";

const NOW = new Date("2026-12-01T04:00:00Z");

describe("farFutureDateMessage", () => {
  it("is quiet up to and including exactly five years from today", () => {
    expect(farFutureDateMessage("2026-12-01", NOW)).toBeNull();
    expect(farFutureDateMessage("2020-01-01", NOW)).toBeNull();
    expect(farFutureDateMessage("2031-12-01", NOW)).toBeNull();
  });
  it("warns from the day after, for a day or a date-and-time", () => {
    const warning = "That date is more than 5 years away. Check it is right.";
    expect(farFutureDateMessage("2031-12-02", NOW)).toBe(warning);
    expect(farFutureDateMessage("2035-01-01T09:30", NOW)).toBe(warning);
  });
  it("ignores blank and unreadable text", () => {
    for (const value of ["", "  ", null, undefined, "soon", "01/01/2035"]) expect(farFutureDateMessage(value, NOW)).toBeNull();
  });
});
