import { describe, expect, it } from "vitest";
import { holidayDayLabel } from "./holiday-day-label";

describe("holidayDayLabel", () => {
  it("shows the date without a weekday", () => {
    expect(holidayDayLabel("2026-08-09")).toBe("9 Aug 2026");
    expect(holidayDayLabel("2026-12-25")).toBe("25 Dec 2026");
  });
});
