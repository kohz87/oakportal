import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormPhoneControl } from "./PublicFormPhoneControl";

describe("PublicFormPhoneControl", () => {
  // A made-up phone question with the given rules.
  const field = (rules: Record<string, unknown> = {}, isRequired = false): PublicFormField => ({
    id: "f1", key: "mobile", type: "SHORT_TEXT", label: "Mobile", helpText: null, placeholder: null, isRequired, hideLabel: false,
    isReadOnly: false, isIdNumber: false, condition: null, options: [], inputType: "phone",
    validation: readFieldValidation({ splitPhoneCountryCode: true, ...rules }),
  });
  const html = (f: PublicFormField, value: string, aria = {}) =>
    renderToStaticMarkup(<PublicFormPhoneControl field={f} value={value} id="pf-mobile" aria={aria} />);

  it("renders the code select and the number box under their names", () => {
    const out = html(field(), "");
    expect(out).toContain('name="answer:mobile:code"');
    expect(out).toContain('name="answer:mobile"');
    expect(out).toContain('aria-label="Country code"');
  });

  it("selects the code and shows the number of a stored value", () => {
    const out = html(field(), "+44 7700 900000");
    expect(out).toContain('value="+44" selected=""');
    expect(out).toContain('value="7700 900000"');
  });

  it("uses the question's default code for a value with no code", () => {
    expect(html(field({ phoneDefaultCountryCode: "+60" }), "91234567")).toContain('value="+60" selected=""');
  });

  it("adds an unlisted stored code to the select", () => {
    expect(html(field(), "+999 123")).toContain('value="+999" selected=""');
  });

  it("makes only the number required", () => {
    const out = html(field({}, true), "");
    expect(out).toMatch(/<input[^>]*required[^>]*name="answer:mobile"|<input[^>]*name="answer:mobile"[^>]*required/);
    expect(out).not.toMatch(/<select[^>]*required/);
  });

  it("marks the number with its error", () => {
    const out = html(field(), "", { "aria-invalid": true, "aria-describedby": "pf-mobile-error" });
    expect(out).toMatch(/<input[^>]*aria-invalid="true"[^>]*name="answer:mobile"|<input[^>]*name="answer:mobile"[^>]*aria-invalid="true"/);
  });
});
