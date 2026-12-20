import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { checkNumberRules } from "./check-number-rules";

describe("checkNumberRules", () => {
  it("passes a blank answer", () => {
    expect(checkNumberRules(readFieldValidation({ min: 1 }), "", false)).toBeNull();
  });

  it("refuses text that is not a number", () => {
    expect(checkNumberRules(readFieldValidation({}), "abc")).toBe("Enter a number.");
  });

  it("accepts a number on the minimum and refuses one below it", () => {
    const rules = readFieldValidation({ min: 3 });
    expect(checkNumberRules(rules, "3")).toBeNull();
    expect(checkNumberRules(rules, "2")).toBe("Enter a number of at least 3.");
  });

  it("accepts a number on the maximum and refuses one above it", () => {
    const rules = readFieldValidation({ max: 10 });
    expect(checkNumberRules(rules, "10")).toBeNull();
    expect(checkNumberRules(rules, "11")).toBe("Enter a number of at most 10.");
  });

  it("requires exactly the equal value", () => {
    const rules = readFieldValidation({ equal: 7 });
    expect(checkNumberRules(rules, "7")).toBeNull();
    expect(checkNumberRules(rules, "8")).toBe("Enter exactly 7.");
  });

  it("checks decimals and negative bounds", () => {
    expect(checkNumberRules(readFieldValidation({ min: -2.5 }), "-2.5")).toBeNull();
    expect(checkNumberRules(readFieldValidation({ min: -2.5 }), "-3")).toBe("Enter a number of at least -2.5.");
  });

  it("reads a comma-grouped number", () => {
    expect(checkNumberRules(readFieldValidation({ max: 999 }), "1,000")).toBe("Enter a number of at most 999.");
  });

  it("skips the minimum and the exact value for a partial draft, but keeps the maximum", () => {
    const rules = readFieldValidation({ min: 5, max: 10, equal: 7 });
    expect(checkNumberRules(rules, "1", true)).toBeNull();
    expect(checkNumberRules(rules, "11", true)).toBe("Enter a number of at most 10.");
  });

  it("ignores formula bounds, which are not ported", () => {
    const rules = readFieldValidation({ minFormula: "[x] * 2" });
    expect(checkNumberRules(rules, "1")).toBeNull();
  });
});
