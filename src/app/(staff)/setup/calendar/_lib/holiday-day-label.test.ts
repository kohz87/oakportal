import { describe, expect, it } from "vitest";
import { holidayDayLabel } from "./holiday-day-label";

describe("holidayDayLabel", () => {
  it("adds the weekday", () => {
    expect(holidayDayLabel("2026-08-09")).toBe("Sun 9 Aug 2026");
    expect(holidayDayLabel("2026-12-25")).toBe("Fri 25 Dec 2026");
  });
});
