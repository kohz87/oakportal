import { describe, expect, it } from "vitest";
import { pickHolidayYear } from "./pick-holiday-year";

describe("pickHolidayYear", () => {
  it("uses the requested year when it has holidays", () => {
    expect(pickHolidayYear([2026, 2027], "2027", 2026)).toBe(2027);
  });
  it("otherwise uses the current year or the first year after it", () => {
    expect(pickHolidayYear([2026, 2027], undefined, 2026)).toBe(2026);
    expect(pickHolidayYear([2026, 2027], "1999", 2026)).toBe(2026);
  });
  it("falls back to the latest year when every year is earlier", () => {
    expect(pickHolidayYear([2025, 2026], undefined, 2028)).toBe(2026);
  });
  it("gives nothing when there are no years", () => {
    expect(pickHolidayYear([], "2026", 2026)).toBeUndefined();
  });
});
