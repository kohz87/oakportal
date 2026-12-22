import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { WizardMasterStep } from "./WizardMasterStep";

const specs: FieldSpec[] = [
  { key: "custom.agm_time", label: "AGM time", type: "time", choices: [], source: "inferred" },
  { key: "custom.agm_venue", label: "AGM venue", type: "text", choices: [], source: "inferred" },
];

describe("WizardMasterStep badge", () => {
  it("says Fix 1 field when the AGM time is not a time", () => {
    const html = renderToStaticMarkup(<WizardMasterStep specs={specs} values={{ "custom.agm_time": "abc" }} problems={{ "custom.agm_time": "Enter a time like 14:00 or 2:30pm." }} onChange={() => undefined} />);
    expect(html).toContain("Fix 1 field");
    expect(html).not.toContain(">Ready<");
  });
  it("names an optional value that is blank, and says Ready once everything is answered", () => {
    const html = renderToStaticMarkup(<WizardMasterStep specs={specs} values={{ "custom.agm_time": "2:30 pm", "custom.agm_venue": "" }} onChange={() => undefined} />);
    expect(html).toContain(">1 still blank<");
    expect(html).not.toContain(">Ready<");
    expect(renderToStaticMarkup(<WizardMasterStep specs={specs} values={{ "custom.agm_time": "2:30 pm", "custom.agm_venue": "ZZ" }} onChange={() => undefined} />)).toContain(">Ready<");
    expect(html).not.toContain("Missing data");
    expect(html).not.toContain("Fix ");
  });
  it("counts a yes or no nobody answered as still blank", () => {
    const agreed: FieldSpec[] = [{ key: "custom.agreed", label: "Terms agreed", type: "boolean", choices: [], source: "set" }];
    const show = (values: Record<string, string>) => renderToStaticMarkup(<WizardMasterStep specs={agreed} values={values} onChange={() => undefined} />);
    expect(show({})).toContain(">1 still blank<");
    expect(show({ "custom.agreed": "No" })).toContain(">Ready<");
  });
  it("draws each value's control from its type, not a plain box", () => {
    const typed: FieldSpec[] = [
      { key: "custom.agm_date", label: "AGM date", type: "date", choices: [], source: "stored" },
      { key: "custom.issue_price", label: "Issue price", type: "currency", choices: [], source: "inferred" },
      ...specs,
    ];
    const html = renderToStaticMarkup(<WizardMasterStep specs={typed} values={{}} onChange={() => undefined} />);
    expect(html).toContain("date-input");
    expect(html).toContain("money-prefix");
    expect(html).toContain("time-input");
  });
});
