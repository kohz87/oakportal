import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { toEditableField } from "./to-editable-field";

const row = (over: Record<string, unknown>) =>
  ({ id: "f1", key: "dormant_details", label: "Dormant details", type: "SHORT_TEXT", isRequired: false, options: null, condition: null, inputType: null, ...over }) as unknown as FormField;

describe("toEditableField", () => {
  const controller = row({ id: "f0", key: "a", label: "Company status" });
  const imported = { condition: { fieldKey: "a", operator: "equals", value: "x" } };

  it("keeps an imported rule apart, with its plain words, and lets the editor hold it", () => {
    const field = toEditableField(row(imported), [controller, row(imported)]);
    expect(field.condition).toBeNull();
    expect(field.conditionRaw).toEqual(imported.condition);
    expect(field.ruleUneditable).toBe(false);
    expect(field.ruleSummary).toBe("Shown when 'Company status' is 'x'");
    expect(field.conditionUnsupported).toBe(false);
  });
  it("marks a rule that points at a question that is not on the form", () => {
    const field = toEditableField(row(imported), [row(imported)]);
    expect(field.conditionUnsupported).toBe(true);
    expect(field.ruleSummary).toBeNull();
  });
  it("reads Oakportal's own condition as before", () => {
    const own = row({ condition: { fieldKey: "a", equals: "x" } });
    const field = toEditableField(own, [controller, own]);
    expect(field.condition).toEqual({ fieldKey: "a", equals: "x" });
    expect(field.ruleUneditable).toBe(false);
    expect(field.conditionUnsupported).toBe(false);
  });
  it("marks a rule the editor cannot hold (a group inside an and group) as uneditable", () => {
    const nested = row({ condition: { logic: "and", rules: [{ logic: "or", rules: [{ fieldKey: "a", operator: "is_empty" }] }] } });
    expect(toEditableField(nested, [controller, nested]).ruleUneditable).toBe(true);
  });
  it("keeps a stored Side by side layout, so the next save does not turn it back into a list", () => {
    expect(toEditableField(row({ type: "SINGLE_CHOICE", validation: { choiceLayout: "row" } }), []).choiceSettings?.layout).toBe("row");
  });
  it("reads the setup, with the summary switch from the keys it is given", () => {
    const field = toEditableField(row({ subtext: "A hint" }), [], new Set(["dormant_details"]));
    expect(field.setup?.hint).toBe("A hint");
    expect(field.setup?.showOnSummary).toBe(true);
  });
  it("keeps the input type that tells a repeat-group marker from a page break", () => {
    expect(toEditableField(row({ type: "PAGE_BREAK", inputType: "repeat_end" }), []).inputType).toBe("repeat_end");
  });
  it("offers a choice question's stored values to rules, and reports its choice problems in words", () => {
    const options = [{ label: "I do not confirm", value: "No" }, { label: "Again", value: "No" }];
    const field = toEditableField(row({ type: "SINGLE_CHOICE", options }), []);
    expect(field.ruleChoices).toEqual([{ value: "No", label: "I do not confirm" }, { value: "No", label: "Again" }]);
    expect(field.optionProblems).toEqual(["Two choices save the same answer, so a client's pick can show as the other one."]);
    expect(toEditableField(row({}), []).ruleChoices).toBeUndefined();
  });
  it("reads the width, the new-row flag and whether it is a page break", () => {
    const field = toEditableField(row({ layoutWidth: 50, validation: { layoutBreakBefore: true } }), []);
    expect(field).toMatchObject({ layoutWidth: 50, breakBefore: true, isPageBreak: false });
    expect(toEditableField(row({ layoutWidth: 40 }), []).layoutWidth).toBe(100);
    expect(toEditableField(row({ type: "PAGE_BREAK", inputType: null }), []).isPageBreak).toBe(true);
    expect(toEditableField(row({ type: "PAGE_BREAK", inputType: "repeat_start" }), []).isPageBreak).toBe(false);
  });
  it("a question linked to a list offers the list's choices to a rule and checks the minimum against them", () => {
    const linked = row({ type: "MULTIPLE_CHOICE", optionPresetId: "list1", options: null, validation: { minSelectedOptions: 2 } });
    const resolved = { ...linked, options: { choices: [{ value: "SGD", label: "SGD - Singapore Dollar" }, { value: "USD", label: "USD - US Dollar" }, { value: "EUR", label: "EUR - Euro" }], mapTo: null, presetId: null } } as unknown as FormField;
    const field = toEditableField(linked, [linked], new Set(), resolved);
    expect(field.ruleChoices?.map((choice) => choice.value)).toEqual(["SGD", "USD", "EUR"]);
    expect(field.optionProblems).toEqual([]);
    // Without the list's choices the same question looks short of choices.
    expect(toEditableField(linked, [linked]).optionProblems).not.toEqual([]);
  });
});
