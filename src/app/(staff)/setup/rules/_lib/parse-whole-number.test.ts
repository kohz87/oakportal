import { describe, expect, it } from "vitest";
import { parseWholeNumber } from "./parse-whole-number";

describe("parseWholeNumber", () => {
  it("reads whole numbers within range", () => {
    expect(parseWholeNumber(" 31 ", 1, 31)).toBe(31);
    expect(parseWholeNumber("-6", -10, 10)).toBe(-6);
  });
  it("rejects decimals, text, blanks and out of range values", () => {
    expect(parseWholeNumber("1.5", 1, 31)).toBeNull();
    expect(parseWholeNumber("abc", 1, 31)).toBeNull();
    expect(parseWholeNumber("", 1, 31)).toBeNull();
    expect(parseWholeNumber("32", 1, 31)).toBeNull();
  });
});
