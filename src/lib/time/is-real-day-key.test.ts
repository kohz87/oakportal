import { describe, expect, it } from "vitest";
import { isRealDayKey } from "./is-real-day-key";

describe("isRealDayKey", () => {
  it("accepts real days, including 29 February in a leap year", () => {
    expect(isRealDayKey("2026-11-25")).toBe(true);
    expect(isRealDayKey("2028-02-29")).toBe(true);
  });
  it("refuses days that do not exist and malformed text", () => {
    for (const bad of ["2026-13-01", "2026-02-30", "2027-02-29", "2026-00-10", "2026-1-1", "", "abc"]) expect(isRealDayKey(bad)).toBe(false);
  });
});
