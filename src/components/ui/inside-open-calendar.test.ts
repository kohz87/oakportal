import { describe, expect, it } from "vitest";
import { insideOpenCalendar } from "./inside-open-calendar";

describe("insideOpenCalendar", () => {
  it("counts a press inside the calendar, and nothing else, as inside", () => {
    const inside = { closest: (selector: string) => (selector === "[data-keeps-parent-open]" ? {} : null) };
    const outside = { closest: () => null };
    expect(insideOpenCalendar(inside)).toBe(true);
    expect(insideOpenCalendar(outside)).toBe(false);
    expect(insideOpenCalendar(null)).toBe(false);
    expect(insideOpenCalendar({} as { closest: () => unknown })).toBe(false);
  });
});
