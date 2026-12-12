import { describe, expect, it } from "vitest";
import { suggestInitials } from "./suggest-initials";

describe("suggestInitials", () => {
  it("takes the first letter of each word", () => {
    expect(suggestInitials("Mei Ling Tan")).toBe("MLT");
  });
  it("splits on hyphens and extra spaces", () => {
    expect(suggestInitials("  mary-jane  o'neil ")).toBe("MJO");
  });
  it("skips punctuation at the start of a word", () => {
    expect(suggestInitials("(Bob) Tan")).toBe("BT");
  });
  it("keeps a whole character for names in other scripts", () => {
    expect(suggestInitials("陈伟明")).toBe("陈");
  });
  it("keeps at most four letters", () => {
    expect(suggestInitials("a b c d e f")).toBe("ABCD");
  });
  it("returns nothing when the name has no letters or digits", () => {
    expect(suggestInitials("")).toBe("");
    expect(suggestInitials("--")).toBe("");
  });
});
