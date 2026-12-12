import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { toEditableField } from "./to-editable-field";

const row = (over: Record<string, unknown>) =>
  ({ id: "f1", key: "dormant_details", label: "Dormant details", type: "SHORT_TEXT", isRequired: false, options: null, condition: null, inputType: null, ...over }) as unknown as FormField;

describe("toEditableField", () => {
  const controller = row({ id: "f0", key: "a", label: "Company status" });
  const imported = { condition: { fieldKey: "a", operator: "equals", value: "x" } };

  it("keeps an imported rule apart, with its plain words", () => {
    const field = toEditableField(row(imported), [controller, row(imported)]);
    expect(field.condition).toBeNull();
    expect(field.hasImportedRule).toBe(true);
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
    expect(field.hasImportedRule).toBe(false);
    expect(field.conditionUnsupported).toBe(false);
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
});
