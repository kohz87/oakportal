import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastContext } from "@/components/ui/ToastContext";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { FieldTypesCard } from "./FieldTypesCard";

vi.mock("../actions/save-field-types-action", () => ({ saveFieldTypesAction: vi.fn(async () => ({ ok: true, version: 2 })) }));

const SPECS: FieldSpec[] = [
  { key: "custom.agm_date", label: "AGM date", type: "date", choices: [], source: "inferred" },
  { key: "custom.agm_venue", label: "AGM venue", type: "text", choices: [], source: "inferred" },
];

function render(specs: FieldSpec[], canEdit = true, asksYear = false) {
  return renderToStaticMarkup(
    <ToastContext.Provider value={{ toast: vi.fn() }}>
      <FieldTypesCard templateId="tpl-zz-1" specs={specs} canEdit={canEdit} asksYear={asksYear} />
    </ToastContext.Provider>,
  );
}

// Static markup only: choosing a type in the browser is not covered here.
describe("FieldTypesCard", () => {
  it("shows a row per field, with Automatic naming the type it would get", () => {
    const html = render(SPECS);
    expect(html).toContain("AGM date");
    expect(html).toContain("AGM venue");
    expect(html).toContain("Automatic (date)");
    expect(html).toContain("Automatic (text)");
  });

  it("shows the options box for a field already set to a choice", () => {
    const html = render([{ key: "custom.venue", label: "Venue", type: "choice", choices: [{ value: "Hall", label: "Hall" }], source: "set" }]);
    expect(html).toContain("One option per line");
    expect(html).toContain("Hall");
  });

  it("disables the controls without permission", () => {
    const html = render(SPECS, false);
    expect(html).toContain("Only people who can change templates");
    expect(html.match(/disabled=""/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it("asks which question holds the financial year only when the template prints directors' fees, among the questions that can", () => {
    expect(render(SPECS)).not.toContain("Financial year of the document");
    const html = render([{ ...SPECS[0]!, documentYear: true }, { key: "custom.count", label: "Head count", type: "number", choices: [], source: "set" }], true, true);
    const select = html.slice(html.indexOf("Financial year of the document"));
    expect(select).toMatch(/<option value="custom\.agm_date" selected="">AGM date/);
    expect(select).not.toContain('value="custom.count"');
  });

  it("says when the template asks for no values", () => {
    expect(render([])).toContain("The saved template asks for no values.");
  });
});
