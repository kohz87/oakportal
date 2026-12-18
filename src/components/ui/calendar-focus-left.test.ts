import { describe, expect, it } from "vitest";
import { calendarFocusLeft } from "./calendar-focus-left";

describe("calendarFocusLeft", () => {
  const inside = { contains: (node: Node) => node === (inner as unknown as Node) };
  const inner = {};
  const other = {} as Node;
  it("is false while focus is in the calendar or the box", () => {
    expect(calendarFocusLeft(inner as unknown as Node, inside, null)).toBe(false);
    expect(calendarFocusLeft(other, { contains: () => false }, { contains: (node: Node) => node === other })).toBe(false);
  });
  it("is true when focus is on the page body or anything else outside both", () => {
    expect(calendarFocusLeft(other, inside, null)).toBe(true);
    expect(calendarFocusLeft(other, inside, { contains: () => false })).toBe(true);
  });
  it("is false when there is no calendar left to close", () => {
    expect(calendarFocusLeft(other, null, null)).toBe(false);
    expect(calendarFocusLeft(null, inside, null)).toBe(false);
  });
});
