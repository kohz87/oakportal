import { describe, expect, it } from "vitest";
import { moveCalendarDay } from "./move-calendar-day";

const NONE = {};

describe("moveCalendarDay", () => {
  it("moves a day with the arrow keys, and a week with up and down", () => {
    expect(moveCalendarDay("2026-12-31", "ArrowRight", false, NONE)).toBe("2027-01-01");
    expect(moveCalendarDay("2026-03-01", "ArrowLeft", false, NONE)).toBe("2026-02-28");
    expect(moveCalendarDay("2026-12-03", "ArrowUp", false, NONE)).toBe("2026-11-26");
    expect(moveCalendarDay("2026-12-26", "ArrowDown", false, NONE)).toBe("2027-01-02");
  });
  it("goes to the Sunday and Saturday of the week with Home and End", () => {
    expect(moveCalendarDay("2026-12-02", "Home", false, NONE)).toBe("2026-11-29");
    expect(moveCalendarDay("2026-12-02", "End", false, NONE)).toBe("2026-12-05");
  });
  it("moves a month with the page keys, and a year with Shift", () => {
    expect(moveCalendarDay("2026-01-31", "PageDown", false, NONE)).toBe("2026-02-28");
    expect(moveCalendarDay("2028-02-29", "PageUp", true, NONE)).toBe("2027-02-28");
    expect(moveCalendarDay("2026-12-02", "PageDown", true, NONE)).toBe("2027-12-02");
  });
  it("stays inside the bounds", () => {
    expect(moveCalendarDay("2026-12-15", "PageUp", false, { min: "2026-12-01" })).toBe("2026-12-01");
    expect(moveCalendarDay("2026-12-10", "ArrowRight", false, { max: "2026-12-10" })).toBe("2026-12-10");
  });
  it("gives null for keys that do not move the day", () => {
    for (const key of ["a", "Enter", "Tab", "Escape"]) {
      expect(moveCalendarDay("2026-12-02", key, false, NONE)).toBeNull();
    }
  });
});
