import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormDateControl } from "./PublicFormDateControl";

describe("PublicFormDateControl", () => {
  const today = "2026-12-20";
  // A made-up date question with the given rules.
  const field = (rules: Record<string, unknown>, isRequired = false): PublicFormField => ({
    id: "f1", key: "visit", type: "SHORT_TEXT", label: "Visit", helpText: null, placeholder: null, isRequired, hideLabel: false,
    isReadOnly: false, isIdNumber: false, condition: null, options: [], inputType: "date", validation: readFieldValidation(rules),
  });
  const html = (f: PublicFormField, value = "") => renderToStaticMarkup(<PublicFormDateControl field={f} value={value} id="pf-visit" aria={{}} today={today} />);

  it("is a native date box with its fixed bounds", () => {
    const out = html(field({ minDate: "2026-12-25", maxDate: "2027-01-31" }));
    expect(out).toContain('type="date"');
    expect(out).toContain('min="2026-12-25"');
    expect(out).toContain('max="2027-01-31"');
  });

  it("leaves a relative bound out of the markup, so a stale one can never stop a submit without script", () => {
    expect(html(field({ minDateFieldKey: "start", minDateOffsetDays: 2 }))).not.toContain("min=");
  });

  it("shows today and cannot change it when always today is set", () => {
    const out = html(field({ alwaysDefaultToday: true }), "2020-01-01");
    expect(out).toContain('value="2026-12-20"');
    expect(out).toContain('readOnly=""');
  });

  it("follows the question's required setting", () => {
    expect(renderToStaticMarkup(<PublicFormDateControl field={field({}, true)} value="" id="pf-visit" aria={{}} today={today} />)).toContain("required");
    expect(renderToStaticMarkup(<PublicFormDateControl field={field({}, false)} value="" id="pf-visit" aria={{}} today={today} />)).not.toContain("required");
  });
});
