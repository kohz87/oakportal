import { describe, expect, it } from "vitest";
import { monthEndDayKey } from "./mas-period-end";

describe("monthEndDayKey", () => {
  it("returns the last day of the month, leap years included", () => {
    expect(monthEndDayKey("2025-11")).toBe("2025-11-30");
    expect(monthEndDayKey("2026-12")).toBe("2026-12-31");
    expect(monthEndDayKey("2028-02")).toBe("2028-02-29");
  });

  it("rejects anything that is not a year and month", () => {
    expect(() => monthEndDayKey("2025-13")).toThrow(RangeError);
    expect(() => monthEndDayKey("2025-11-30")).toThrow(RangeError);
  });
});
