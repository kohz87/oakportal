import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormTimeZoneControl } from "./PublicFormTimeZoneControl";

describe("PublicFormTimeZoneControl", () => {
  // A made-up time question with the given rules.
  const field = (rules: Record<string, unknown> = {}): PublicFormField => ({
    id: "f1", key: "call", type: "SHORT_TEXT", label: "Call time", helpText: null, placeholder: null, isRequired: false, hideLabel: false,
    isReadOnly: false, isIdNumber: false, condition: null, options: [], inputType: "time_timezone", validation: readFieldValidation(rules),
  });
  const html = (f: PublicFormField, value: unknown) =>
    renderToStaticMarkup(<PublicFormTimeZoneControl field={f} value={value} id="pf-call" aria={{}} />);

  it("renders the time and the zone under their names", () => {
    const out = html(field(), "");
    expect(out).toContain('name="answer:call"');
    expect(out).toContain('name="answer:call:zone"');
  });

  it("shows an imported object as a 12-hour time with its zone selected", () => {
    const out = html(field(), { time: "14:30", timezone: "Asia/Tokyo" });
    expect(out).toContain('value="2:30 pm"');
    expect(out).toContain('value="Asia/Tokyo" selected=""');
  });

  it("uses the question's default zone for a value with none", () => {
    expect(html(field({ timezoneDefault: "Asia/Hong_Kong" }), "")).toContain('value="Asia/Hong_Kong" selected=""');
  });

  it("puts the label's id on the time box, and shows each zone as a plain city name", () => {
    const out = html(field(), "");
    expect(out).toMatch(/<input[^>]*id="pf-call"/);
    expect(out).toContain(">Kuala Lumpur<");
    expect(out).not.toContain(">Asia/Kuala_Lumpur<");
  });
});
