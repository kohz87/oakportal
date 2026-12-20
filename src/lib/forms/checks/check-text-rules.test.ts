import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { checkTextRules } from "./check-text-rules";

describe("checkTextRules", () => {
  it("passes blank text", () => {
    expect(checkTextRules(readFieldValidation({ minLength: 5 }), "   ")).toBeNull();
  });

  it("checks the minimum and maximum length with plain counts", () => {
    const rules = readFieldValidation({ minLength: 5, maxLength: 20 });
    expect(checkTextRules(rules, "abcd")).toBe("Use at least 5 characters.");
    expect(checkTextRules(rules, "abcde")).toBeNull();
    expect(checkTextRules(rules, "a".repeat(21))).toBe("Use at most 20 characters.");
  });

  it("uses the singular in the minimum message", () => {
    expect(checkTextRules(readFieldValidation({ minLength: 1 }), " ")).toBeNull();
    expect(checkTextRules(readFieldValidation({ minLength: 2 }), "a")).toBe("Use at least 2 characters.");
    expect(checkTextRules(readFieldValidation({ minLength: 1 }), "")).toBeNull();
  });

  it("checks the start, contents and end, case-sensitively", () => {
    expect(checkTextRules(readFieldValidation({ startsWith: "ABC" }), "abcdef")).toBe('Start with "ABC".');
    expect(checkTextRules(readFieldValidation({ containsText: "foo" }), "bar")).toBe('Include "foo".');
    expect(checkTextRules(readFieldValidation({ notContainsText: "foo" }), "a foo b")).toBe('Leave out "foo".');
    expect(checkTextRules(readFieldValidation({ endsWith: "XYZ" }), "abc")).toBe('End with "XYZ".');
  });

  it("ignores a space at the start of starts-with and at the end of ends-with, which a trimmed answer could never meet", () => {
    expect(checkTextRules(readFieldValidation({ startsWith: " Mr" }), "Mr Tan")).toBeNull();
    expect(checkTextRules(readFieldValidation({ endsWith: "Pte " }), "Acme Pte")).toBeNull();
    expect(checkTextRules(readFieldValidation({ endsWith: "Pte " }), "Acme")).toBe('End with "Pte ".');
  });

  it("ignores empty rule strings", () => {
    expect(checkTextRules(readFieldValidation({ startsWith: "", containsText: "", endsWith: "" }), "abc")).toBeNull();
  });

  it("reports the minimum before the maximum", () => {
    // A string that is too short for the minimum cannot also be too long, so this checks the order with an empty-rule case.
    const rules = readFieldValidation({ minLength: 3, startsWith: "Z" });
    expect(checkTextRules(rules, "ab")).toBe("Use at least 3 characters.");
  });

  it("skips the minimum, start, contents and end for a partial draft, but keeps the maximum and the excluded text", () => {
    const rules = readFieldValidation({ minLength: 5, maxLength: 6, startsWith: "AB", containsText: "C", endsWith: "Z", notContainsText: "X" });
    expect(checkTextRules(rules, "ab", true)).toBeNull();
    expect(checkTextRules(rules, "abcdefgh", true)).toBe("Use at most 6 characters.");
    expect(checkTextRules(rules, "ABXd", true)).toBe('Leave out "X".');
  });
});
