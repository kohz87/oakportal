import { publicOption } from "../../../../../../tests/helpers/public-option";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormControl } from "./PublicFormControl";

const aria = { "aria-invalid": undefined, "aria-describedby": undefined } as never;

function render(inputType: string | null, rules: Record<string, unknown> = {}, value: unknown = "", extra: Partial<PublicFormField> = {}, answers: Record<string, unknown> = {}): string {
  const field: PublicFormField = {
    id: "q", key: "q", type: "SHORT_TEXT", label: "Q", helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [],
    inputType, validation: readFieldValidation(rules), ...extra,
  };
  return renderToStaticMarkup(<PublicFormControl field={field} value={value} uploads={[]} uploadUrl="/f/x/upload" id="pub-q" aria={aria} answers={answers} today="2026-12-20" />);
}

describe("PublicFormControl by answer type", () => {
  it("gives each answer type its own box, with the browser attributes from the rules", () => {
    expect(render("email")).toContain('type="email"');
    expect(render("number", { min: 1, max: 9 })).toMatch(/type="number"[^>]*min="1"[^>]*max="9"|min="1"[^>]*max="9"[^>]*type="number"/);
    expect(render("text", { minLength: 3, maxLength: 8 })).toContain('maxLength="8"');
    expect(render(null)).toContain('maxLength="500"');
  });
  it("shows a number answer stored with a comma as the number it means, not as a blank box", () => {
    expect(render("number", {}, "1,000")).toContain('value="1000"');
  });
  it("keeps a number answer exactly as stored when it has no comma, such as a leading zero", () => {
    expect(render("number", {}, "018956")).toContain('value="018956"');
  });
  it("switches off a dropdown and a choice list that cannot be changed", () => {
    const options = [publicOption("a", "A"), publicOption("b", "B")];
    expect(render(null, {}, "a", { type: "DROPDOWN", options, isReadOnly: true })).toMatch(/<select[^>]*disabled/);
    expect(render(null, {}, "a", { type: "SINGLE_CHOICE", options, isReadOnly: true })).toMatch(/<input[^>]*disabled/);
    expect(render(null, {}, "a", { type: "DROPDOWN", options })).not.toMatch(/<select[^>]*disabled/);
  });
  it("gives a date box its fixed bounds from today and a date", () => {
    const fixed = render("date", { minDate: "today", maxDate: "2027-01-31" });
    expect(fixed).toContain('type="date"');
    expect(fixed).toContain('min="2026-12-20"');
    expect(fixed).toContain('max="2027-01-31"');
    // A relative bound is added by script from the other box; the markup holds none (see PublicFormDateControl).
    expect(render("date", { minDateFieldKey: "start", minDateOffsetDays: 3 }, "", {}, { start: "2026-12-20" })).not.toContain("min=");
  });
  it("splits the phone only when the question asks for it, with the default code", () => {
    expect(render("phone")).not.toContain("q:code");
    const split = render("phone", { splitPhoneCountryCode: true, phoneDefaultCountryCode: "+60" });
    expect(split).toContain('name="answer:q:code"');
    expect(split).toContain('value="+60" selected');
  });
  it("gives a time its time box and zone list", () => {
    const html = render("time_timezone", { timezoneDefault: "Asia/Tokyo" }, { time: "14:30", timezone: "Asia/Tokyo" });
    expect(html).toContain('name="answer:q:zone"');
    expect(html).toContain("2:30 pm");
  });
  it("shows the two imported list questions as a plain long text box that is not required", () => {
    const html = render("shareholding_list", {}, "Ordinary 100", { isRequired: false });
    expect(html).toContain("<textarea");
    expect(html).toContain("Ordinary 100");
  });
});
