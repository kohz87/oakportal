import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { toEditableField } from "./to-editable-field";

const row = (over: Record<string, unknown>) =>
  ({ id: "f1", key: "dormant_details", label: "Dormant details", type: "SHORT_TEXT", isRequired: false, options: null, condition: null, inputType: null, ...over }) as unknown as FormField;

describe("toEditableField", () => {
  it("marks an imported condition Oakportal cannot apply", () => {
    const field = toEditableField(row({ condition: { fieldKey: "a", operator: "equals", value: "x" } }));
    expect(field.condition).toBeNull();
    expect(field.conditionUnsupported).toBe(true);
  });
  it("reads a condition Oakportal applies as supported", () => {
    const field = toEditableField(row({ condition: { fieldKey: "a", equals: "x" } }));
    expect(field.condition).toEqual({ fieldKey: "a", equals: "x" });
    expect(field.conditionUnsupported).toBe(false);
  });
  it("keeps the input type that tells a repeat-group marker from a page break", () => {
    expect(toEditableField(row({ type: "PAGE_BREAK", inputType: "repeat_end" })).inputType).toBe("repeat_end");
  });
});
