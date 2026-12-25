import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import { BuilderFieldRow } from "./BuilderFieldRow";

vi.mock("./FieldEditDrawer", () => ({ FieldEditDrawer: () => null }));

const base: EditableField = { id: "f1", version: "v1", key: "dormant_details", label: "Dormant details", type: "SHORT_TEXT", isRequired: false, choices: [], mapTo: null, presetId: null, condition: null };

describe("BuilderFieldRow", () => {
  it("marks a question whose rule cannot be checked", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, conditionUnsupported: true }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("Rule needs attention");
  });
  it("shows an imported rule in plain words under the question", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, ruleSummary: "Shown when 'A' has an answer" }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("Shown when &#x27;A&#x27; has an answer");
    expect(html).toContain(">Condition<");
  });
  it("names a page break with a blank label Next page, not an empty row", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, type: "PAGE_BREAK", label: "", isPageBreak: true }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("<b>Next page</b>");
  });
  it("has no such mark on an ordinary question", () => {
    expect(renderToStaticMarkup(<BuilderFieldRow formId="form" field={base} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />)).not.toContain("Rule needs attention");
  });
  it("marks a question whose choices have a problem", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, optionProblems: ["Two choices save the same answer."] }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("Choices need attention");
  });
  it("shows the width class, the width in words and a new row", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, layoutWidth: 50, breakBefore: true }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("frm-w-50 frm-new");
    expect(html).toContain("50% wide");
    expect(html).toContain("New row");
  });
  it("a page break is full width with no width text", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, type: "PAGE_BREAK", label: null, isPageBreak: true, layoutWidth: 25 }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("frm-w-100");
    expect(html).not.toContain("wide");
    expect(html).toContain("Next page");
  });
});


describe("BuilderFieldRow inside a repeating section", () => {
  it("shows which section a question is in", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, sectionTitle: "Directors" }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("In Directors");
    expect(html).not.toContain("Not used inside a section");
  });
  it("warns about an upload, a signature or a name check inside one", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, type: "FILE_UPLOAD", sectionTitle: "Directors" }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("Not used inside a section");
  });
  it("names a marker as a repeating section start", () => {
    const html = renderToStaticMarkup(<BuilderFieldRow formId="form" field={{ ...base, type: "PAGE_BREAK", inputType: "repeat_start" }} isFirst isLast earlierFields={[]} allFields={[]} hasAnswers={false} presets={[]} />);
    expect(html).toContain("Repeating section start");
  });
});
