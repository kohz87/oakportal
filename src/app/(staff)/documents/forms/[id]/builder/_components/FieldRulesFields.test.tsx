import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { EditableField } from "../_lib/editable-field";
import { FieldRulesFields } from "./FieldRulesFields";

const base = { id: "q1", version: "v1", key: "visit", label: "Visit date", isRequired: false, choices: [], mapTo: null, presetId: null, condition: null };

describe("FieldRulesFields", () => {
  it("shows the date groups for a date question with the stored rules as hidden originals", () => {
    const field = { ...base, type: "SHORT_TEXT", inputType: "date", rules: readFieldValidation({ minDate: "2027-01-01" }) } as EditableField & { rules: ReturnType<typeof readFieldValidation> };
    const out = renderToStaticMarkup(<FieldRulesFields field={field} dateFields={[]} allFields={[]} />);
    expect(out).toContain('name="date-mode:min"');
    expect(out).toContain('name="date-mode:max"');
    expect(out).toContain('name="originalRules"');
    expect(out).toContain('name="originalInputType"');
  });

  it("shows an empty line for a choice question", () => {
    const field = { ...base, type: "SINGLE_CHOICE", inputType: null, rules: readFieldValidation({}) } as EditableField & { rules: ReturnType<typeof readFieldValidation> };
    expect(renderToStaticMarkup(<FieldRulesFields field={field} dateFields={[]} allFields={[]} />)).toContain("No rules for this kind of question.");
  });
});
