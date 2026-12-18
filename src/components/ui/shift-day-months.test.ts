import { describe, expect, it } from "vitest";
import { shiftDayMonths } from "./shift-day-months";

describe("shiftDayMonths", () => {
  it("cuts the day to the last day of a shorter month", () => {
    expect(shiftDayMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(shiftDayMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(shiftDayMonths("2026-03-31", -1)).toBe("2026-02-28");
  });
  it("keeps the day of the month when it exists in the target month", () => {
    expect(shiftDayMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(shiftDayMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(shiftDayMonths("2026-05-10", 24)).toBe("2028-05-10");
  });
  it("moves by years in whole months and keeps 29 February only in leap years", () => {
    expect(shiftDayMonths("2028-02-29", -12)).toBe("2027-02-28");
  });
  it("returns the same day for zero months", () => {
    expect(shiftDayMonths("2026-05-10", 0)).toBe("2026-05-10");
  });
});
