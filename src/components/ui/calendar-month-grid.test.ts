import { describe, expect, it } from "vitest";
import { calendarMonthGrid } from "./calendar-month-grid";

describe("calendarMonthGrid", () => {
  it("shows six Sunday-first weeks that start on the Sunday before the 1st", () => {
    const grid = calendarMonthGrid(2026, 12);
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe("2026-11-29");
    expect(grid[2]).toBe("2026-12-01");
    expect(grid[41]).toBe("2027-01-09");
  });
  it("starts on the 1st when the 1st is a Sunday", () => {
    const grid = calendarMonthGrid(2026, 2);
    expect(grid[0]).toBe("2026-02-01");
    expect(grid[28]).toBe("2026-03-01");
  });
  it("handles a leap February and the first month of 1900", () => {
    const leap = calendarMonthGrid(2028, 2);
    expect(leap[0]).toBe("2028-01-30");
    expect(leap[30]).toBe("2028-02-29");
    const first = calendarMonthGrid(1900, 1);
    expect(first[0]).toBe("1899-12-31");
    expect(first).toHaveLength(42);
  });
  it("gives day keys one day apart", () => {
    const grid = calendarMonthGrid(2026, 12);
    for (const day of grid) expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (let index = 1; index < grid.length; index++) {
      const gap = Date.parse(grid[index] + "T00:00:00Z") - Date.parse(grid[index - 1] + "T00:00:00Z");
      expect(gap).toBe(86_400_000);
    }
  });
});
