import { describe, expect, it } from "vitest";
import { occurrenceStatusLabel } from "./occurrence-status-label";

describe("occurrenceStatusLabel", () => {
  it("shows the date slice for an open row and the status for every other row", () => {
    expect(occurrenceStatusLabel({ status: "OPEN", timingState: "OVERDUE" })).toBe("Overdue");
    expect(occurrenceStatusLabel({ status: "OPEN", timingState: "DUE" })).toBe("Due");
    expect(occurrenceStatusLabel({ status: "OPEN", timingState: "UPCOMING" })).toBe("Upcoming");
    expect(occurrenceStatusLabel({ status: "CANCELLED", timingState: null })).toBe("Cancelled");
    expect(occurrenceStatusLabel({ status: "WAIVED", timingState: null })).toBe("Waived");
    expect(occurrenceStatusLabel({ status: "BILLED", timingState: null })).toBe("Billed");
    expect(occurrenceStatusLabel({ status: "OPEN", timingState: null })).toBe("Open");
  });
});
