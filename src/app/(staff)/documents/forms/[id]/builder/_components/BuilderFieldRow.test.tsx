import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import { BuilderFieldRow } from "./BuilderFieldRow";

vi.mock("./FieldEditDrawer", () => ({ FieldEditDrawer: () => null }));

const base: EditableField = { id: "f1", key: "dormant_details", label: "Dormant details", type: "SHORT_TEXT", isRequired: false, choices: [], mapTo: null, presetId: null, condition: null };

describe("BuilderFieldRow", () => {
  it("marks a question whose rule cannot be checked", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, conditionUnsupported: true }} isFirst isLast earlierFields={[]} presets={[]} />);
    expect(html).toContain("Rule needs attention");
  });
  it("shows an imported rule in plain words under the question", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, hasImportedRule: true, ruleSummary: "Shown when 'A' has an answer" }} isFirst isLast earlierFields={[]} presets={[]} />);
    expect(html).toContain("Shown when &#x27;A&#x27; has an answer");
    expect(html).toContain(">Condition<");
  });
  it("has no such mark on an ordinary question", () => {
    expect(renderToStaticMarkup(<BuilderFieldRow formId="form" field={base} isFirst isLast earlierFields={[]} presets={[]} />)).not.toContain("Rule needs attention");
  });
  it("marks a question whose choices have a problem", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, optionProblems: ["Two choices save the same answer."] }} isFirst isLast earlierFields={[]} presets={[]} />);
    expect(html).toContain("Choices need attention");
  });
});
