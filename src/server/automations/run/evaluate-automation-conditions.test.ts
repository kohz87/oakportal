import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { evaluateFieldRule } from "@/server/forms/rules/evaluate-field-rule";
import { serializeChoiceEntry } from "@/server/forms/choices/serialize-choice-entry";
import { factValue } from "../facts/fact-value";
import { evaluateAutomationConditions } from "./evaluate-automation-conditions";

const rule = (fieldKey: string, operator: string, value = "", extra: Record<string, unknown> = {}) => ({ fieldKey, operator, value, simple: false, ...extra });

describe("evaluateAutomationConditions", () => {
  it("{} means always", () => {
    expect(evaluateAutomationConditions({}, {})).toEqual({ met: true, reason: null });
  });

  it("fails closed on an operator it cannot check, including the visibility operators", () => {
    for (const operator of ["is_visible", "is_not_visible", "made_up"]) {
      const outcome = evaluateAutomationConditions({ groups: [{ logic: "and", rules: [rule("answer.x", operator)] }] }, { "answer.x": "y" });
      expect(outcome.met, operator).toBe(false);
    }
  });

  it("fails closed on a condition that cannot be read", () => {
    expect(evaluateAutomationConditions({ foo: 1 }, {}).met).toBe(false);
    expect(evaluateAutomationConditions({ groups: [{ logic: "xor", rules: [] }] }, {}).met).toBe(false);
  });

  it("joins the rules of a group with and or or, and the groups with or", () => {
    const facts = { "answer.a": "1", "answer.b": "2" };
    const andGroup = { groups: [{ logic: "and", rules: [rule("answer.a", "equals", "1"), rule("answer.b", "equals", "9")] }] };
    const orGroup = { groups: [{ logic: "or", rules: [rule("answer.a", "equals", "1"), rule("answer.b", "equals", "9")] }] };
    const twoGroups = { groups: [{ logic: "and", rules: [rule("answer.b", "equals", "9")] }, { logic: "and", rules: [rule("answer.a", "equals", "1")] }] };
    expect(evaluateAutomationConditions(andGroup, facts).met).toBe(false);
    expect(evaluateAutomationConditions(orGroup, facts).met).toBe(true);
    expect(evaluateAutomationConditions(twoGroups, facts).met).toBe(true);
  });

  it("compares a typed number as a number", () => {
    const outcome = evaluateAutomationConditions({ groups: [{ logic: "and", rules: [rule("answer.n", "equals", "5", { typed: 5 })] }] }, { "answer.n": 5 });
    expect(outcome.met).toBe(true);
  });
});

describe("evaluateAutomationConditions: the skip reason", () => {
  it("names the question by its label", () => {
    const conditions = { groups: [{ logic: "and", rules: [{ fieldKey: "answer.entity_type", operator: "equals", value: "Company" }] }] };
    expect(evaluateAutomationConditions(conditions, {}, { "answer.entity_type": "Entity type" }).reason).toBe("Conditions not met: Entity type did not match.");
  });
});

describe("conditions on the stored facts agree with the rule on the raw answer, for choices (property)", () => {
  const codeArb = fc.constantFrom("opt_one", "opt_two", "other");
  const entryArb = fc
    .record({ value: codeArb, detailText: fc.constantFrom("", "ZZ words"), childValue: fc.option(codeArb, { nil: null }) })
    .map(({ value, detailText, childValue }) => serializeChoiceEntry({ value, detailText, children: childValue ? [{ value: childValue, detailText: "", children: [] }] : [] }));
  const answerArb = fc.oneof(entryArb, fc.array(entryArb, { maxLength: 3 }));

  it("gives the same result for every operator", () => {
    fc.assert(
      fc.property(answerArb, fc.constantFrom("equals", "not_equals", "contains", "is_empty", "not_empty"), codeArb, (answer, operator, value) => {
        const onFacts = evaluateAutomationConditions({ groups: [{ logic: "and", rules: [rule("answer.k", operator, value)] }] }, { "answer.k": factValue(answer) });
        expect(onFacts.met).toBe(evaluateFieldRule({ fieldKey: "answer.k", operator, value }, { "answer.k": answer }));
      }),
    );
  });
});
