import { describe, expect, it } from "vitest";
import { formatPhone } from "./format-phone";

describe("formatPhone", () => {
  it("writes every Singapore number the same way", () => {
    expect(formatPhone("+65 86149726")).toBe("+65 8614 9726");
    expect(formatPhone("+65 8849 5113")).toBe("+65 8849 5113");
    expect(formatPhone("88495113")).toBe("+65 8849 5113");
    expect(formatPhone("6588495113")).toBe("+65 8849 5113");
    expect(formatPhone("+6561234567")).toBe("+65 6123 4567");
  });
  it("keeps other numbers as typed, with tidy spaces", () => {
    expect(formatPhone("+44  20 7946 0958")).toBe("+44 20 7946 0958");
    expect(formatPhone("12345678")).toBe("12345678");
  });
  it("gives an empty text for no number", () => {
    expect(formatPhone(null)).toBe("");
    expect(formatPhone("  ")).toBe("");
  });
});
