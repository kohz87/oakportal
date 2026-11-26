import { describe, expect, it } from "vitest";
import type { PublicFormField } from "./public-form-view";
import { visiblePageFields } from "./visible-page-fields";

function field(key: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return { id: key, key, type: "SHORT_TEXT", label: key, helpText: null, placeholder: null, isRequired: true, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra };
}

describe("visiblePageFields", () => {
  const fields = [field("has_nominee"), field("nominee_name", { condition: { fieldKey: "has_nominee", equals: "Yes" } })];

  it("hides a question whose condition is not met", () => {
    expect(visiblePageFields(fields, { has_nominee: "No" }).map((f) => f.key)).toEqual(["has_nominee"]);
  });

  it("shows a met conditional question but never as required", () => {
    const shown = visiblePageFields(fields, { has_nominee: "Yes" });
    expect(shown.map((f) => f.key)).toEqual(["has_nominee", "nominee_name"]);
    expect(shown[0]?.isRequired).toBe(true);
    expect(shown[1]?.isRequired).toBe(false);
  });
});
