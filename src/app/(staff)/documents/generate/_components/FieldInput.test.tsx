import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";
import { FieldInput } from "./FieldInput";

// Static markup only: typing and ticking are browser behaviour, checked by the unit tests of the value rules.
describe("FieldInput", () => {
  const spec = (type: FieldType, choices: FieldSpec["choices"] = []): FieldSpec => {
  return { key: "custom.x", label: "Field", type, choices, source: "set" };
}

  const render = (field: FieldSpec, value = "", problem?: string) => {
  return renderToStaticMarkup(<FieldInput spec={field} name="n" value={value} problem={problem} onChange={vi.fn()} />);
}

  it("gives a date a date box", () => {
    expect(render(spec("date"))).toContain('placeholder="e.g. 1 Dec 2026"');
  });

  it("gives a time a time box with its clock button", () => {
    expect(render(spec("time"))).toContain('aria-label="Choose a time"');
  });

  it("asks yes or no as a list that starts unanswered", () => {
    expect(render(spec("boolean"))).toContain('<option value="" selected="">Choose…</option><option value="Yes">Yes</option><option value="No">No</option>');
    expect(render(spec("boolean"), "No")).toContain('<option value="No" selected="">No</option>');
  });

  it("shows an answer that is not in its list instead of looking unanswered", () => {
    expect(render(spec("choice", [{ value: "Yes", label: "Yes" }]), "yes")).toContain('<option value="yes" selected="">yes (not in the list)</option>');
  });

  it("gives a choice a dropdown with Choose first", () => {
    const html = render(spec("choice", [{ value: "Hall", label: "Hall" }]));
    expect(html).toContain("<select");
    expect(html.indexOf("Choose…")).toBeLessThan(html.indexOf("Hall"));
  });

  // GH15: an agreement without an effective date takes effect on signing, which no date box could say.
  it("takes a date or the words for an effective date, and keeps the date box alone for any other date", () => {
    const effective: FieldSpec = { ...spec("date"), key: "agreement.effectiveDate" };
    expect(render(effective)).toMatch(/placeholder="e\.g\. 1 Dec 2026"[\s\S]*Print “the date of signing” instead/);
    const inWords = render(effective, "the date of signing");
    expect(inWords).toMatch(/<input[^>]*readOnly=""[^>]*value="the date of signing"/);
    expect(inWords).toContain("Choose a date instead");
    expect(render(spec("date"))).not.toContain("the date of signing");
  });

  it("shows S$ before an amount", () => {
    expect(render(spec("currency"))).toContain("S$");
  });

  it("shows a problem under the control and marks the control invalid", () => {
    const html = render(spec("number"), "many", "Enter a number.");
    expect(html).toContain('role="alert"');
    expect(html).toContain("Enter a number.");
    expect(html).toContain('aria-invalid="true"');
  });

  it("keeps the message inside its field and links it to the control", () => {
    const html = render(spec("time"), "abc", "Enter a time.");
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain('id="' + id + '" class="form-error"');
    expect(html.indexOf("Enter a time.")).toBeLessThan(html.indexOf("</label>"));
  });
});
