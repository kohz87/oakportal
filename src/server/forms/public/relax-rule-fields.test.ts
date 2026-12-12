import { describe, expect, it } from "vitest";
import type { PublicFormField } from "./public-form-view";
import { relaxRuleFields } from "./relax-rule-fields";

function field(key: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return { id: key, key, type: "SHORT_TEXT", label: key, helpText: null, placeholder: null, isRequired: true, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra };
}

describe("relaxRuleFields", () => {
  it("keeps every question, and marks one with a rule as required without the browser requiring it", () => {
    const fields = [field("has_nominee"), field("nominee_name", { condition: { fieldKey: "has_nominee", equals: "Yes" } })];
    const shown = relaxRuleFields(fields);
    expect(shown.map((f) => f.key)).toEqual(["has_nominee", "nominee_name"]);
    expect(shown[0]?.isRequired).toBe(true);
    expect(shown[1]?.isRequired).toBe(false);
    expect(shown[1]?.requiredMark).toBe(true);
  });
});
