import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import type { FieldSetup } from "../_lib/field-setup";
import { FieldGeneralFields } from "./FieldGeneralFields";

vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

const base: EditableField = {
  id: "f1",
  version: "v1",
  key: "dormant_details",
  label: "Dormant details",
  type: "SHORT_TEXT",
  isRequired: false,
  choices: [],
  mapTo: null,
  presetId: null,
  condition: null,
};

const setupOf = (inputType: string | null): FieldSetup => ({
  hint: "",
  placeholder: "",
  helpTooltip: { enabled: false, mode: "hover", text: "" },
  hideLabel: false,
  readOnly: false,
  showOnSummary: false, nameCheckRequired: true,
  key: "dormant_details",
  type: "PARAGRAPH",
  defaultValue: "",
  info: {
    inputType,
    body: "<p>ZZ text</p>",
    url: "",
    caption: "",
    showInPdf: false,
    inlineCard: false,
    bare: false,
    stopsProgress: false,
    tint: null,
    faq: { defaultState: "collapsed", search: true, mainToggle: false, mainExpanded: false, items: [] },
  },
});

describe("FieldGeneralFields", () => {
  it("allows a label of 1000 characters (Oakcloud's limit)", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={base} />);
    expect(html).toContain('maxLength="1000"');
    expect(html).not.toContain('maxLength="200"');
  });

  it("has no show or hide rule boxes: the rule is on the Conditions tab", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={base} />);
    expect(html).not.toContain("conditionFieldKey");
    expect(html).not.toContain("Replace with a simple condition");
  });

  it("labels a repeat-group end marker by its name, not as a page break", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={{ ...base, type: "PAGE_BREAK", inputType: "repeat_end" } as EditableField} />);
    expect(html).toContain("Repeating section end");
  });

  it("says each choice problem in plain words", () => {
    const field = { ...base, type: "DROPDOWN" as const, optionProblems: ["Two choices save the same answer, so a client's pick can show as the other one."] };
    expect(renderToStaticMarkup(<FieldGeneralFields field={field} />)).toContain("Two choices save the same answer");
  });

  it("shows the information editor and no label box for a text block", () => {
    const field = { ...base, type: "PARAGRAPH" as const, label: null };
    const html = renderToStaticMarkup(<FieldGeneralFields field={field} setup={setupOf("info_text")} onSetup={() => {}} />);
    expect(html).toContain("Information type");
    expect(html).not.toContain('name="label"');
  });

  it("keeps the label box, named for what it is, on a heading and an FAQ", () => {
    const field = { ...base, type: "PARAGRAPH" as const };
    const heading = renderToStaticMarkup(<FieldGeneralFields field={field} setup={setupOf("info_heading_2")} onSetup={() => {}} />);
    expect(heading).toContain("Heading text");
    expect(heading).toContain('name="label"');
    const faq = renderToStaticMarkup(<FieldGeneralFields field={field} setup={setupOf("info_faq")} onSetup={() => {}} />);
    expect(faq).toContain("Main header");
  });

  it("does not require a label for a hidden question or a text block", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={{ ...base, type: "HIDDEN" }} />);
    expect(html).not.toMatch(/<input[^>]*name="label"[^>]*required/);
  });
});

describe("FieldGeneralFields: the label box", () => {
  it("is required for a question", () => {
    expect(renderToStaticMarkup(<FieldGeneralFields field={base} />)).toMatch(/<input[^>]*name="label"[^>]*required|<input[^>]*required[^>]*name="label"/);
  });

  it("may be left blank for a page break (a page with no heading)", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={{ ...base, type: "PAGE_BREAK", label: "", isPageBreak: true }} />);
    expect(html).not.toMatch(/<input[^>]*name="label"[^>]*required|<input[^>]*required[^>]*name="label"/);
  });
});
