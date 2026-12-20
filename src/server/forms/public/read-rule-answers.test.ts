import { describe, expect, it } from "vitest";
import { answerInputName } from "./answer-input-name";
import { readRuleAnswers, type RuleControl } from "./read-rule-answers";

const none = new Set<string>();

describe("readRuleAnswers", () => {
  it("trims typed text the way the server does, so a rule sees the same answer", () => {
    const fields = [{ key: "a", type: "SHORT_TEXT" }];
    const controls: RuleControl[] = [{ name: answerInputName("a"), type: "text", value: "Private " }];
    expect(readRuleAnswers(controls, fields, none).a).toBe("Private");
  });

  it("trims leading and trailing spaces and newlines from typed text", () => {
    const fields = [{ key: "a", type: "SHORT_TEXT" }];
    const controls: RuleControl[] = [{ name: answerInputName("a"), type: "text", value: "  yes\n" }];
    expect(readRuleAnswers(controls, fields, none).a).toBe("yes");
  });

  it("treats whitespace-only text as blank, so a kept answer is not overridden", () => {
    const fields = [{ key: "a", type: "SHORT_TEXT" }];
    const controls: RuleControl[] = [{ name: answerInputName("a"), type: "text", value: "   " }];
    expect(readRuleAnswers(controls, fields, new Set(["a"])).a).toBe("kept");
  });

  it("trims the value of the checked radio button", () => {
    const fields = [{ key: "a", type: "SINGLE_CHOICE" }];
    const controls: RuleControl[] = [
      { name: answerInputName("a"), type: "radio", value: " Yes ", checked: true },
      { name: answerInputName("a"), type: "radio", value: "No", checked: false },
    ];
    expect(readRuleAnswers(controls, fields, none).a).toBe("Yes");
  });

  it("trims each checked checkbox value for a multiple choice question", () => {
    const fields = [{ key: "a", type: "MULTIPLE_CHOICE" }];
    const controls: RuleControl[] = [
      { name: answerInputName("a"), type: "checkbox", value: " A", checked: true },
      { name: answerInputName("a"), type: "checkbox", value: "B ", checked: true },
    ];
    expect(readRuleAnswers(controls, fields, none).a).toEqual(["A", "B"]);
  });

  it("leaves text that needs no trimming unchanged, and leaves a question with no control out", () => {
    const fields = [
      { key: "a", type: "SHORT_TEXT" },
      { key: "b", type: "SHORT_TEXT" },
    ];
    const controls: RuleControl[] = [{ name: answerInputName("a"), type: "text", value: "Private" }];
    const answers = readRuleAnswers(controls, fields, none);
    expect(answers.a).toBe("Private");
    expect("b" in answers).toBe(false);
  });

  it("a dropdown that takes its own answer is read as the stored value when its wording is typed", () => {
    const fields = [{ key: "CUR", type: "DROPDOWN", dropdownChoices: [{ value: "SGD", label: "SGD - Singapore Dollar" }] }];
    const answers = readRuleAnswers([{ name: "answer:CUR", type: "text", value: "SGD - Singapore Dollar" }], fields, new Set());
    expect(answers.CUR).toBe("SGD");
  });
});

describe("readRuleAnswers for a question inside a repeating section", () => {
  it("reads one answer per entry when the page has no single control, so a rule outside the section agrees with the server", async () => {
    const { evaluateFieldRule } = await import("@/server/forms/rules/evaluate-field-rule");
    const controls: RuleControl[] = [
      { name: "answer:kind#0", type: "radio", value: "Individual", checked: true },
      { name: "answer:kind#0", type: "radio", value: "Corporate", checked: false },
      { name: "answer:kind#1", type: "radio", value: "Individual", checked: false },
      { name: "answer:kind#1", type: "radio", value: "Corporate", checked: true },
    ];
    const answers = readRuleAnswers(controls, [{ key: "kind", type: "SINGLE_CHOICE" }], none);
    expect(answers.kind).toEqual(["Individual", "Corporate"]);
    // The server judges the same rule on the stored list: one entry being Corporate shows the question, in both places.
    const rule = { fieldKey: "kind", equals: "Corporate" };
    expect(evaluateFieldRule(rule, answers)).toBe(true);
    expect(evaluateFieldRule(rule, { kind: ["Individual", "Individual"] })).toBe(false);
  });
});
