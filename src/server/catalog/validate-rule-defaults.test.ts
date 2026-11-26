import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { validateRuleDefaults, type RuleParameter } from "./validate-rule-defaults";

const parameters: RuleParameter[] = [
  { key: "fye", type: "STRING", validation: null },
  { key: "months", type: "INTEGER", validation: null },
  { key: "rate", type: "DECIMAL", validation: null },
  { key: "exempt", type: "BOOLEAN", validation: null },
  { key: "due", type: "DATE", validation: null },
  { key: "basis", type: "ENUM", validation: { options: ["MONTHS", "DAYS"] } },
];

describe("validateRuleDefaults", () => {
  it("accepts defaults that match each parameter type", () => {
    expect(() =>
      validateRuleDefaults("rule-1", { fye: "31 Dec", months: 3, rate: 0.5, exempt: false, due: "2026-06-30", basis: "DAYS" }, parameters),
    ).not.toThrow();
  });

  it("rejects a key the rule does not define", () => {
    expect(() => validateRuleDefaults("rule-1", { other: 1 }, parameters)).toThrow(ValidationError);
  });

  it("rejects a value of the wrong type", () => {
    expect(() => validateRuleDefaults("rule-1", { months: "3" }, parameters)).toThrow(ValidationError);
    expect(() => validateRuleDefaults("rule-1", { months: 2.5 }, parameters)).toThrow(ValidationError);
  });

  it("rejects an ENUM value outside its options", () => {
    expect(() => validateRuleDefaults("rule-1", { basis: "WEEKS" }, parameters)).toThrow(ValidationError);
  });

  it("rejects a DATE that is not a real calendar day", () => {
    expect(() => validateRuleDefaults("rule-1", { due: "2026-02-30" }, parameters)).toThrow(ValidationError);
  });
});
