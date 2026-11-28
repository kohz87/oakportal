import { describe, expect, it } from "vitest";
import { buildNewRuleDefinition } from "./build-new-rule-definition";
import { DEFAULT_SIMPLE_EXPRESSION } from "./simple-expression-draft";

const values = {
  code: " SG_SAMPLE ",
  name: "Sample rule",
  description: "",
  recurrence: { kind: "ANNUALLY" as const, interval: "1" },
  milestoneKey: "due",
  milestoneName: "Due",
  milestoneType: "STATUTORY" as const,
  simple: { ...DEFAULT_SIMPLE_EXPRESSION, kind: "DAY_OF_MONTH" as const, day: "30" },
};

describe("buildNewRuleDefinition", () => {
  it("builds one milestone with the simple date rule", () => {
    const definition = buildNewRuleDefinition(values);
    expect(definition).toMatchObject({ code: "SG_SAMPLE", name: "Sample rule", parameters: [] });
    expect(definition.milestones).toEqual([
      expect.objectContaining({ key: "due", expression: { kind: "DAY_OF_MONTH", day: 30 }, displayOrder: 0 }),
    ]);
  });
  it("throws a ValidationError when the date rule is out of range", () => {
    expect(() => buildNewRuleDefinition({ ...values, simple: { ...values.simple, day: "45" } })).toThrow("Check the numbers in the date rule.");
  });
});
