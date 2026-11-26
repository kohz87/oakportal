import { describe, expect, it } from "vitest";
import { splitHighlight } from "./split-highlight";
import { clampPage } from "./clamp-page";

describe("splitHighlight", () => {
  it("marks every case-insensitive match and keeps the rest", () => {
    expect(splitHighlight("The term of two years, two (2) years.", "TWO")).toEqual([
      { text: "The term of ", highlight: false },
      { text: "two", highlight: true },
      { text: " years, ", highlight: false },
      { text: "two", highlight: true },
      { text: " (2) years.", highlight: false },
    ]);
  });

  it("returns the text unchanged for a blank term", () => {
    expect(splitHighlight("Kopi Lane", "   ")).toEqual([{ text: "Kopi Lane", highlight: false }]);
  });
});

describe("clampPage", () => {
  it("keeps the page inside 1..count", () => {
    expect(clampPage(0, 3)).toBe(1);
    expect(clampPage(9, 3)).toBe(3);
    expect(clampPage(2.7, 3)).toBe(2);
    expect(clampPage(Number.NaN, 3)).toBe(1);
    expect(clampPage(2, 0)).toBe(1);
  });
});
