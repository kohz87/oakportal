import { describe, expect, it } from "vitest";
import { calendarMonthAllowed } from "./calendar-month-allowed";

const MIN = "2026-12-10";
const MAX = "2027-02-15";

describe("calendarMonthAllowed", () => {
  it("is false for months wholly outside the bounds", () => {
    expect(calendarMonthAllowed(2026, 11, MIN, MAX)).toBe(false);
    expect(calendarMonthAllowed(2027, 3, MIN, MAX)).toBe(false);
    expect(calendarMonthAllowed(2026, 0, MIN, MAX)).toBe(false);
  });
  it("is true for months that hold at least one allowed day", () => {
    expect(calendarMonthAllowed(2026, 12, MIN, MAX)).toBe(true);
    expect(calendarMonthAllowed(2027, 2, MIN, MAX)).toBe(true);
  });
  it("rolls months 0 and 13 into the neighbouring years", () => {
    expect(calendarMonthAllowed(2026, 13, MIN, MAX)).toBe(true);
  });
  it("is always true with no bounds", () => {
    expect(calendarMonthAllowed(1900, 1)).toBe(true);
  });
});
