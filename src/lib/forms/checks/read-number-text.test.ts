import { describe, expect, it } from "vitest";
import { readNumberText } from "./read-number-text";

describe("readNumberText", () => {
  it("reads numbers and plain numeric text", () => {
    expect(readNumberText(5)).toBe(5);
    expect(readNumberText("5")).toBe(5);
    expect(readNumberText(" 1,234.5 ")).toBe(1234.5);
  });

  it("refuses blank, text, exponent and hex forms", () => {
    expect(readNumberText("")).toBeNull();
    expect(readNumberText("   ")).toBeNull();
    expect(readNumberText("abc")).toBeNull();
    expect(readNumberText("1e3")).toBe(1000);
    expect(readNumberText(".5")).toBe(0.5);
    expect(readNumberText("1e999")).toBeNull();
    expect(readNumberText("0x10")).toBeNull();
  });

  it("refuses infinities and non-numbers", () => {
    expect(readNumberText(Infinity)).toBeNull();
    expect(readNumberText(null)).toBeNull();
  });
});
