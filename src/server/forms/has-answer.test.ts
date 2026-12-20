import { describe, expect, it } from "vitest";
import { hasAnswer } from "./has-answer";

describe("hasAnswer", () => {
  it("is true for text with a visible character and for a list with something in it", () => {
    expect(hasAnswer("Ann")).toBe(true);
    expect(hasAnswer("x")).toBe(true);
    expect(hasAnswer(["tax"])).toBe(true);
    expect(hasAnswer(["a"])).toBe(true);
  });

  it("is false for blank text, nothing, and an empty list", () => {
    expect(hasAnswer("  ")).toBe(false);
    expect(hasAnswer(undefined)).toBe(false);
    expect(hasAnswer(null)).toBe(false);
    expect(hasAnswer([])).toBe(false);
  });

  it("a choice kept with its Other text counts as answered", () => {
    expect(hasAnswer({ value: "other", detailText: "Made up note" })).toBe(true);
    expect(hasAnswer({ value: "  " })).toBe(false);
  });

  it("is false for a repeating section's list of blank entries, and true once one entry has something", () => {
    expect(hasAnswer(["", ""])).toBe(false);
    expect(hasAnswer([[], []])).toBe(false);
    expect(hasAnswer(["", "Bo"])).toBe(true);
  });
});
