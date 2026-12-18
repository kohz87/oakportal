import { describe, expect, it } from "vitest";
import { pressedOutside } from "./pressed-outside";

describe("pressedOutside", () => {
  const popover = { contains: (node: Node) => node === (inPopover as unknown as Node) };
  const inPopover = { closest: () => null };
  it("is false for a press inside the popover", () => {
    expect(pressedOutside(popover, inPopover as unknown as Node)).toBe(false);
  });
  it("is false for a press inside an open date calendar (drawn outside the popover), so picking a day keeps the popover open", () => {
    const inCalendar = { closest: (selector: string) => (selector === "[data-keeps-parent-open]" ? {} : null) };
    expect(pressedOutside(popover, inCalendar as unknown as Node)).toBe(false);
  });
  it("is true for any other press", () => {
    expect(pressedOutside(popover, { closest: () => null } as unknown as Node)).toBe(true);
  });
});
