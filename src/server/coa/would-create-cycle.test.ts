import { describe, expect, it } from "vitest";
import { wouldCreateCycle } from "./would-create-cycle";

describe("wouldCreateCycle", () => {
  const parentOf = new Map<string, string | null>([
    ["root", null],
    ["child", "root"],
    ["grandchild", "child"],
    ["other", null],
  ]);

  it("refuses a parent that is the account or one of its descendants", () => {
    expect(wouldCreateCycle("root", "root", parentOf)).toBe(true);
    expect(wouldCreateCycle("root", "grandchild", parentOf)).toBe(true);
    expect(wouldCreateCycle("child", "grandchild", parentOf)).toBe(true);
  });

  it("allows an unrelated or ancestor-free parent", () => {
    expect(wouldCreateCycle("other", "child", parentOf)).toBe(false);
    expect(wouldCreateCycle("grandchild", "root", parentOf)).toBe(false);
  });

  it("stops on a loop that is already in the data", () => {
    const looped = new Map<string, string | null>([
      ["a", "b"],
      ["b", "a"],
    ]);
    expect(wouldCreateCycle("x", "a", looped)).toBe(false);
  });
});
