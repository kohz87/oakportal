import { describe, expect, it } from "vitest";
import { fitFontSize } from "./fit-font-size";

// A fake font that is 0.5 em wide per character.
const widthOf = (text: string) => (size: number) => text.length * size * 0.5;

describe("fitFontSize", () => {
  it("keeps the start size when the text fits", () => {
    expect(fitFontSize(widthOf("Mei Ling Tan"), 552, 64, 20)).toBe(64);
  });

  it("shrinks a long name until it fits", () => {
    const text = "Mei Ling Tan Siew Hwa Abdul Rahman bin Ismail";
    const size = fitFontSize(widthOf(text), 552, 64, 20);
    expect(size).toBeLessThan(64);
    expect(widthOf(text)(size)).toBeLessThanOrEqual(552);
  });

  it("never goes below the minimum size", () => {
    expect(fitFontSize(widthOf("x".repeat(400)), 552, 64, 20)).toBe(20);
  });

  it("keeps the start size for empty text", () => {
    expect(fitFontSize(() => 0, 552, 64, 20)).toBe(64);
  });
});
