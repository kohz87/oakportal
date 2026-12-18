import { describe, expect, it } from "vitest";
import { calendarYears } from "./calendar-years";

describe("calendarYears", () => {
  it("lists 1900 to 2100, newest first, with no bounds", () => {
    const years = calendarYears(2026);
    expect(years).toHaveLength(201);
    expect(years[0]).toBe(2100);
    expect(years[200]).toBe(1900);
  });
  it("narrows to the bounds' years", () => {
    const years = calendarYears(2026, "2020-05-01", "2030-01-01");
    expect(years).toHaveLength(11);
    expect(years[0]).toBe(2030);
    expect(years[10]).toBe(2020);
  });
  it("widens so the shown year is in the list", () => {
    expect(calendarYears(1850).at(-1)).toBe(1850);
    expect(calendarYears(2150)[0]).toBe(2150);
  });
  it("ends at the shown year when only a max is given", () => {
    const years = calendarYears(2026, undefined, "2026-12-31");
    expect(years[0]).toBe(2026);
    expect(years.at(-1)).toBe(1900);
  });
});
