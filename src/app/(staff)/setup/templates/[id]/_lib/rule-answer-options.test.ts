import { describe, expect, it } from "vitest";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { RECORD_CODE_CHOICES } from "@/lib/templates/sections/record-code-choices";
import { ruleAnswerOptions } from "./rule-answer-options";
import { ruleAnswers } from "./rule-answers";
import { startRule } from "./start-rule";

const SPECS: FieldSpec[] = [{ key: "nominee", label: "Nominee", type: "boolean", choices: [], source: "set" }];
const offer = (rule: SectionRule) => ruleAnswerOptions(rule, ruleAnswers(rule.field, SPECS)!);
const labels = (rule: SectionRule) => offer(rule).options.map((option) => (option as { label: string }).label);
const chosen = (rule: SectionRule) => labels(rule)[Number(offer(rule).chosen)];

describe("the answers a rule offers", () => {
  it("lists every value of a record field with fixed values, in words, and stores its code", () => {
    for (const [field, choices] of RECORD_CODE_CHOICES) {
      expect(startRule(field, [])).toEqual({ field, op: "equals", value: choices[0]!.value });
      const { rules } = offer(startRule(field, []));
      expect(rules).toHaveLength(choices.length * 2);
      for (const [index, choice] of choices.entries()) {
        expect(rules[index]).toEqual({ field, op: "equals", value: choice.value });
        for (const value of [choice.value, choice.label]) {
          expect(chosen({ field, op: "equals", value })).toBe(choice.label);
          expect(chosen({ field, op: "notEquals", value })).toBe("Anything except " + choice.label);
        }
      }
    }
  });

  it("offers a yes or no question as Yes and No, and always shows the rule as it is", () => {
    expect(labels({ field: "nominee", op: "equals", value: "No" })).toEqual(["Yes", "No"]);
    expect(chosen({ field: "nominee", op: "notEquals", value: "Yes" })).toBe("Anything except Yes");
    expect(chosen({ field: "nominee", op: "truthy" })).toBe("Anything but No or blank");
    expect(chosen({ field: "nominee", op: "equals", value: "Maybe" })).toBe("Maybe (not in the list)");
    const old: SectionRule = { field: "nominee", op: "equals", value: "Maybe" };
    expect(offer(old).rules.at(-1)).toBe(old);
  });
});
