import { describe, expect, it } from "vitest";
import { billingTotalsLabel } from "./billing-totals-label";
import { billingTotalsNote } from "./billing-totals-note";

describe("billingTotalsNote", () => {
  it("says nothing when one page holds everything", () => {
    expect(billingTotalsNote(30, 30, 50, "S$1.00")).toBeNull();
  });
  it("gives the total of all lines when the list is longer than a page", () => {
    expect(billingTotalsNote(120, 120, 50, "S$5.00")).toBe("Total of all 120 lines: S$5.00. Waived and cancelled lines are not counted.");
  });
  it("says so when the list is capped", () => {
    expect(billingTotalsNote(2000, 2600, 50, "S$5.00")).toBe("Total of the first 2000 of 2600 lines: S$5.00. Waived and cancelled lines are not counted.");
  });
});

describe("billingTotalsLabel", () => {
  it("names what the foot row covers", () => {
    expect(billingTotalsLabel(30, 30, 30)).toBe("Total");
    expect(billingTotalsLabel(50, 120, 120)).toBe("Total on this page");
    expect(billingTotalsLabel(200, 200, 340)).toBe("Total of the first 200 lines");
    expect(billingTotalsLabel(50, 2000, 2600)).toBe("Total on this page");
  });
  it("says when waived and cancelled lines are left out", () => {
    expect(billingTotalsLabel(30, 30, 30, true)).toBe("Total, without waived and cancelled");
    expect(billingTotalsLabel(50, 120, 120, true)).toBe("Total on this page, without waived and cancelled");
    expect(billingTotalsLabel(200, 200, 340, true)).toBe("Total of the first 200 lines, without waived and cancelled");
  });
});
