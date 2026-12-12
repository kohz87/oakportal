import { describe, expect, it } from "vitest";
import { describeFieldRule, type RuleQuestion } from "./describe-field-rule";

const questions: RuleQuestion[] = [
  { key: "company_type", label: "Type of company", options: [{ label: "Private company", value: "PRIVATE" }] },
  { key: "note", label: null },
];

describe("describeFieldRule", () => {
  it("names the question and the option's label", () => {
    expect(describeFieldRule({ fieldKey: "company_type", operator: "equals", value: "PRIVATE" }, questions)).toBe(
      "Shown when 'Type of company' is 'Private company'",
    );
  });

  it("describes Oakportal's simple condition with the same words", () => {
    expect(describeFieldRule({ fieldKey: "company_type", equals: "PRIVATE" }, questions)).toBe("Shown when 'Type of company' is 'Private company'");
  });

  it("brackets a nested group of two or more rules", () => {
    const rule = {
      logic: "or",
      rules: [
        { fieldKey: "company_type", operator: "equals", value: "PRIVATE" },
        {
          logic: "and",
          rules: [
            { fieldKey: "note", operator: "not_empty" },
            { fieldKey: "company_type", operator: "is_empty" },
          ],
        },
      ],
    };
    expect(describeFieldRule(rule, questions)).toBe(
      "Shown when 'Type of company' is 'Private company' or ('Untitled question' has an answer and 'Type of company' has no answer)",
    );
  });

  it("names a question with no label as Untitled question", () => {
    expect(describeFieldRule({ fieldKey: "note", operator: "not_empty" }, questions)).toBe("Shown when 'Untitled question' has an answer");
  });

  it("gives null for a rule that cannot be checked", () => {
    expect(describeFieldRule({ fieldKey: "company_type", operator: "matches", value: "x" }, questions)).toBeNull();
    expect(describeFieldRule({ fieldKey: "gone", operator: "is_empty" }, questions)).toBeNull();
    expect(describeFieldRule({}, questions)).toBeNull();
  });

  it("never shows a question key or an operator code", () => {
    const text = describeFieldRule({ fieldKey: "company_type", operator: "not_equals", value: "PUBLIC" }, questions) ?? "";
    expect(text).toBe("Shown when 'Type of company' is answered and is not 'PUBLIC'");
    expect(text).not.toContain("company_type");
    expect(text).not.toContain("not_equals");
  });
});
