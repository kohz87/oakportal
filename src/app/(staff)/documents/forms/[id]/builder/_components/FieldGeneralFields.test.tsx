import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import { FieldGeneralFields } from "./FieldGeneralFields";

const base: EditableField = {
  id: "f1",
  key: "dormant_details",
  label: "Dormant details",
  type: "SHORT_TEXT",
  isRequired: false,
  choices: [],
  mapTo: null,
  presetId: null,
  condition: null,
};

describe("FieldGeneralFields: imported and orphaned conditions", () => {
  it("warns about an imported condition and offers no way to delete it", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={{ ...base, conditionUnsupported: true }} earlierFields={[]} />);
    expect(html).toContain("cannot apply");
    expect(html).not.toMatch(/remove/i);
  });

  it("shows no imported-condition warning for an ordinary question", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={base} earlierFields={[]} />);
    expect(html).not.toContain("cannot apply");
  });

  it("keeps a condition on a question that is no longer above this one, so saving does not erase it", () => {
    const field = { ...base, condition: { fieldKey: "gone", equals: "Yes" } };
    const html = renderToStaticMarkup(<FieldGeneralFields field={field} earlierFields={[{ key: "a", label: "A" }]} />);
    expect(html).toContain("A question that is no longer above this one");
    expect(html).toMatch(/<option value="gone" selected="">/);
  });

  it("labels a repeat-group end marker by its name, not as a page break", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={{ ...base, type: "PAGE_BREAK", inputType: "repeat_end" } as EditableField} earlierFields={[]} />);
    expect(html).toContain("Repeat group end");
  });
});
