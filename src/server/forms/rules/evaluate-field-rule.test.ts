import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { evaluateFieldRule } from "./evaluate-field-rule";

const leaf = (fieldKey: string, operator: string, value?: unknown) => ({ fieldKey, operator, ...(value === undefined ? {} : { value }) });

describe("evaluateFieldRule", () => {
  it.each<[string, unknown, Record<string, unknown>, boolean]>([
    ["null is shown", null, {}, true],
    ["an empty object is shown", {}, {}, true],
    ["a text is shown", "equals", {}, true],
    ["an array is shown", [leaf("a", "equals", 1)], {}, true],
    ["an unknown operator is shown", leaf("a", "matches", "x"), { a: "y" }, true],
    ["no fieldKey is shown", { operator: "equals", value: "x" }, {}, true],
    ["no operator is shown", { fieldKey: "a", value: "x" }, { a: "y" }, true],
    ["rules holding no object is shown", { rules: ["x"] }, {}, true],
    ["rules that is empty is shown", { logic: "and", rules: [] }, {}, true],
    ["equals matches a text", leaf("a", "equals", "Private"), { a: "Private" }, true],
    ["equals misses another text", leaf("a", "equals", "Private"), { a: "Public" }, false],
    ["equals is strict: number 5 is not the text 5", leaf("a", "equals", 5), { a: "5" }, false],
    ["equals is strict: text 5 is not the number 5", leaf("a", "equals", "5"), { a: 5 }, false],
    ["equals is strict: true is not the text true", leaf("a", "equals", true), { a: "true" }, false],
    ["equals matches an ISO date text", leaf("start", "equals", "2026-12-11"), { start: "2026-12-11" }, true],
    ["equals on a missing answer is false", leaf("a", "equals", "x"), {}, false],
    ["not_equals on a missing answer is false", leaf("a", "not_equals", "x"), {}, false],
    ["not_equals on blank text is false", leaf("a", "not_equals", "x"), { a: "  " }, false],
    ["not_equals on an empty list is false", leaf("a", "not_equals", "x"), { a: [] }, false],
    ["not_equals on another answer is true", leaf("a", "not_equals", "x"), { a: "y" }, true],
    ["not_equals on the same answer is false", leaf("a", "not_equals", "x"), { a: "x" }, false],
    ["contains finds a whole item in a list", leaf("s", "contains", "Payroll"), { s: ["Payroll", "Tax"] }, true],
    ["contains is exact for list items", leaf("s", "contains", "payroll"), { s: ["Payroll"] }, false],
    ["contains reads the value of object items", leaf("s", "contains", "A"), { s: [{ value: "A", detailText: "x" }] }, true],
    ["contains on text ignores case", leaf("s", "contains", "world"), { s: "Hello World" }, true],
    ["contains on a number is false", leaf("s", "contains", "5"), { s: 5 }, false],
    ["contains with a number wanted in a list", leaf("s", "contains", 5), { s: [5] }, true],
    ["an answer object is compared by its value", leaf("c", "equals", "A"), { c: { value: "A", detailText: "note" } }, true],
    ["an answer object with a blank value is empty", leaf("c", "is_empty"), { c: { value: " " } }, true],
    ["a date-time answer with no time is empty", leaf("t", "is_empty"), { t: { time: "", timezone: "x" } }, true],
    ["a date-time answer with a time is not empty", leaf("t", "not_empty"), { t: { time: "09:00", timezone: "x" } }, true],
    ["a list of blank items is empty", leaf("s", "is_empty"), { s: ["", "  "] }, true],
    ["a list with one answer is not empty", leaf("s", "is_empty"), { s: ["", "a"] }, false],
    ["a zero is not empty", leaf("n", "not_empty"), { n: 0 }, true],
    ["null is empty", leaf("a", "is_empty"), { a: null }, true],
    ["a missing answer is empty", leaf("a", "is_empty"), {}, true],
    ["a missing answer is not not_empty", leaf("a", "not_empty"), {}, false],
    ["an inherited property name is not an answer", leaf("constructor", "is_empty"), {}, true],
    ["an inherited property name does not match a value", leaf("toString", "equals", "x"), {}, false],
    ["and needs every rule", { logic: "and", rules: [leaf("a", "equals", 1), leaf("b", "not_empty")] }, { a: 1, b: "x" }, true],
    ["and fails when one rule fails", { logic: "and", rules: [leaf("a", "equals", 1), leaf("b", "not_empty")] }, { a: 1, b: "" }, false],
    ["or needs one rule", { logic: "or", rules: [leaf("a", "equals", 1), leaf("b", "not_empty")] }, { a: 2, b: "x" }, true],
    ["or fails when no rule holds", { logic: "or", rules: [leaf("a", "equals", 1), leaf("b", "not_empty")] }, { a: 2, b: "" }, false],
    ["a group with no logic is and", { rules: [leaf("a", "equals", 1), leaf("b", "equals", 1)] }, { a: 1, b: 2 }, false],
    ["an unknown logic is and", { logic: "xor", rules: [leaf("a", "equals", 1), leaf("b", "equals", 1)] }, { a: 1, b: 2 }, false],
    ["a rule nested or inside and", { logic: "and", rules: [leaf("a", "equals", 1), { logic: "or", rules: [leaf("b", "equals", "x"), leaf("c", "equals", "y")] }] }, { a: 1, b: "no", c: "y" }, true],
    ["a rule nested or inside and fails when the or fails", { logic: "and", rules: [leaf("a", "equals", 1), { logic: "or", rules: [leaf("b", "equals", "x"), leaf("c", "equals", "y")] }] }, { a: 1, b: "no", c: "z" }, false],
    ["the simple shape matches a text answer", { fieldKey: "c", equals: "Private" }, { c: "Private" }, true],
    ["the simple shape misses another text answer", { fieldKey: "c", equals: "Private" }, { c: "Public" }, false],
    ["the simple shape matches a list that includes it", { fieldKey: "s", equals: "Tax" }, { s: ["Payroll", "Tax"] }, true],
    ["the simple shape misses a list without it", { fieldKey: "s", equals: "Tax" }, { s: ["Payroll"] }, false],
  ])("%s", (_name, condition, answers, expected) => {
    expect(evaluateFieldRule(condition, answers)).toBe(expected);
  });

  it.each<[string, boolean]>([
    ["hidden target", false],
    ["visible target", true],
  ])("is_visible and is_not_visible follow a %s", (_name, targetShown) => {
    const fields = [{ key: "b", condition: { fieldKey: "a", operator: "equals", value: "yes" } }];
    const answers = { a: targetShown ? "yes" : "no" };
    expect(evaluateFieldRule(leaf("b", "is_visible"), answers, fields)).toBe(targetShown);
    expect(evaluateFieldRule(leaf("b", "is_not_visible"), answers, fields)).toBe(!targetShown);
  });

  it("treats a missing target as visible", () => {
    expect(evaluateFieldRule(leaf("gone", "is_visible"), {}, [])).toBe(true);
    expect(evaluateFieldRule(leaf("gone", "is_not_visible"), {}, [])).toBe(false);
  });

  it("treats a two-question cycle as hidden", () => {
    const fields = [
      { key: "a", condition: leaf("b", "is_visible") },
      { key: "b", condition: leaf("a", "is_visible") },
    ];
    expect(evaluateFieldRule(leaf("a", "is_visible"), {}, fields)).toBe(false);
    expect(evaluateFieldRule(leaf("a", "is_not_visible"), {}, fields)).toBe(true);
  });

  it("is true when rules contain only a question that is shown", () => {
    expect(evaluateFieldRule({ rules: ["x"] }, {})).toBe(true);
  });

  it("is the same for and and or over any list of equals rules (property)", () => {
    const answerArb = fc.constantFrom("a", "b", "c");
    fc.assert(
      fc.property(fc.array(answerArb, { minLength: 1, maxLength: 5 }), answerArb, (values, answer) => {
        const rules = values.map((value) => leaf("k", "equals", value));
        const expectedAnd = values.every((value) => answer === value);
        const expectedOr = values.some((value) => answer === value);
        expect(evaluateFieldRule({ logic: "and", rules }, { k: answer })).toBe(expectedAnd);
        expect(evaluateFieldRule({ logic: "or", rules }, { k: answer })).toBe(expectedOr);
      }),
    );
  });

  it("a ticked Other option, kept with its text, matches a simple rule that waits for it", () => {
    const answers = { kind: [{ value: "other", detailText: "Made up note" }, "plain"] };
    expect(evaluateFieldRule({ fieldKey: "kind", equals: "other" }, answers, [])).toBe(true);
    expect(evaluateFieldRule({ fieldKey: "kind", equals: "missing" }, answers, [])).toBe(false);
  });
});
