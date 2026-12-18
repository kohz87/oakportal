import { describe, expect, it } from "vitest";
import { valueMenuStep } from "./value-menu-step";

describe("valueMenuStep", () => {
  it("steps down and up, wrapping at the ends", () => {
    expect(valueMenuStep("ArrowDown", 0, 3)).toBe(1);
    expect(valueMenuStep("ArrowDown", 2, 3)).toBe(0);
    expect(valueMenuStep("ArrowUp", 1, 3)).toBe(0);
    expect(valueMenuStep("ArrowUp", 0, 3)).toBe(2);
  });
  it("jumps to the first and last item with Home and End", () => {
    expect(valueMenuStep("Home", 2, 5)).toBe(0);
    expect(valueMenuStep("End", 1, 5)).toBe(4);
  });
  it("ignores other keys and an empty list", () => {
    expect(valueMenuStep("a", 0, 3)).toBeNull();
    expect(valueMenuStep("ArrowDown", 0, 0)).toBeNull();
  });
});
