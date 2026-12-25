import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FormFieldType } from "@/generated/prisma/enums";
import { ID_NUMBER_KEPT_NOTE } from "@/lib/forms/id-number-kept-note";
import type { EditableField } from "../_lib/editable-field";
import type { FieldSetup } from "../_lib/field-setup";
import { FieldSetupFields } from "./FieldSetupFields";

const setup: FieldSetup = {
  hint: "",
  placeholder: "",
  helpTooltip: { enabled: false, mode: "hover", text: "" },
  hideLabel: false,
  readOnly: false,
  showOnSummary: false,
  nameCheckRequired: true,
  key: "zz_name",
  type: "SHORT_TEXT",
  defaultValue: "",
  info: {
    inputType: null,
    body: "",
    url: "",
    caption: "",
    showInPdf: false,
    inlineCard: false,
    bare: false,
    stopsProgress: false,
    tint: null,
    faq: { defaultState: "collapsed", search: true, mainToggle: false, mainExpanded: false, items: [] },
  },
};

const field: EditableField = {
  id: "f1",
  version: "v1",
  key: "zz_name",
  label: "ZZ UX TEST name",
  type: "SHORT_TEXT",
  isRequired: false,
  choices: [],
  mapTo: null,
  presetId: null,
  condition: null,
};

const textTypes: { value: FormFieldType; label: string }[] = [
  { value: "SHORT_TEXT", label: "Short text" },
  { value: "LONG_TEXT", label: "Long text" },
];

describe("FieldSetupFields", () => {
  it("shows the wording, help, behaviour and answer key controls", () => {
    const html = renderToStaticMarkup(
      <FieldSetupFields setup={setup} update={() => {}} field={field} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />,
    );
    for (const text of ["Hint under the label", "Placeholder", "Help tooltip", "Hide label", "Read only", "Show on summary", "Answer key"]) {
      expect(html).toContain(text);
    }
  });

  it("hides the tooltip text when the tooltip is off, and shows it with the hover and click choices when on", () => {
    const off = renderToStaticMarkup(<FieldSetupFields setup={setup} update={() => {}} field={field} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />);
    expect(off).not.toContain("Help text");
    const on = renderToStaticMarkup(
      <FieldSetupFields
        setup={{ ...setup, helpTooltip: { enabled: true, mode: "hover", text: "ZZ help" } }}
        update={() => {}}
        field={field}
        keyUsers={[]}
        typeChoices={textTypes}
        hasAnswers={false}
      />,
    );
    expect(on).toContain("Show on hover");
    expect(on).toContain("Show on click");
    expect(on).toContain("Help text");
  });

  it("shows the rich editor for a click tooltip", () => {
    const html = renderToStaticMarkup(
      <FieldSetupFields
        setup={{ ...setup, helpTooltip: { enabled: true, mode: "inline", text: "<p>ZZ help</p>" } }}
        update={() => {}}
        field={field}
        keyUsers={[]}
        typeChoices={textTypes}
        hasAnswers={false}
      />,
    );
    expect(html).toContain("info-text-editor");
  });

  it("disables show on summary for a paragraph with a reason", () => {
    const html = renderToStaticMarkup(
      <FieldSetupFields
        setup={{ ...setup, type: "PARAGRAPH" }}
        update={() => {}}
        field={{ ...field, type: "PARAGRAPH" }}
        keyUsers={[]}
        typeChoices={[{ value: "PARAGRAPH", label: "Paragraph" }]}
        hasAnswers={false}
      />,
    );
    expect(html).toContain("Only questions that take an answer can be a column in the list of responses.");
    expect(html).toMatch(/<input[^>]*disabled=""[^>]*role="switch"|<input[^>]*role="switch"[^>]*disabled=""/);
  });

  it("names the other questions that use the key, and refuses a change once there are answers", () => {
    const shared = renderToStaticMarkup(
      <FieldSetupFields setup={setup} update={() => {}} field={field} keyUsers={["ZZ one", "ZZ two"]} typeChoices={textTypes} hasAnswers={false} />,
    );
    expect(shared).toContain("2 other questions use this key in their rules: ZZ one, ZZ two");
    const answered = renderToStaticMarkup(<FieldSetupFields setup={setup} update={() => {}} field={field} keyUsers={[]} typeChoices={textTypes} hasAnswers />);
    expect(answered).toContain("It cannot change while the form has responses or saved drafts.");
    expect(answered).toMatch(/<input[^>]*disabled=""/);
  });

  it("offers a default value box only for a hidden question", () => {
    const hidden = renderToStaticMarkup(
      <FieldSetupFields
        setup={{ ...setup, type: "HIDDEN" }}
        update={() => {}}
        field={{ ...field, type: "HIDDEN" }}
        keyUsers={[]}
        typeChoices={[{ value: "HIDDEN", label: "Hidden" }]}
        hasAnswers={false}
      />,
    );
    expect(hidden).toContain("Default value");
    const text = renderToStaticMarkup(<FieldSetupFields setup={setup} update={() => {}} field={field} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />);
    expect(text).not.toContain("Default value");
  });

  it("lists only the allowed question types", () => {
    const html = renderToStaticMarkup(<FieldSetupFields setup={setup} update={() => {}} field={field} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />);
    expect(html).toContain("Long text");
    expect(html).not.toContain("Dropdown");
  });

  it("shows no code words in the text", () => {
    const html = renderToStaticMarkup(<FieldSetupFields setup={setup} update={() => {}} field={field} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />);
    const text = html.replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/\b[A-Z]{2,}_[A-Z_]+\b/);
  });

  it("offers the name check switch for a company name question only", () => {
    const draw = (type: FormFieldType) =>
      renderToStaticMarkup(<FieldSetupFields setup={{ ...setup, type }} update={() => {}} field={{ ...field, type }} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />);
    expect(draw("COMPANY_NAME_CHECK")).toContain("People must check the name before they go on");
    expect(draw("SHORT_TEXT")).not.toContain("People must check the name");
  });

  it("shows staff the fixed ID number note a returning person sees", () => {
    const html = renderToStaticMarkup(<FieldSetupFields setup={setup} update={() => {}} field={{ ...field, isIdNumber: true }} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />);
    expect(html).toContain("It cannot be changed:");
    expect(html).toContain(ID_NUMBER_KEPT_NOTE);
  });

  it("puts the ID number note on its own, above the Behaviour heading", () => {
    const html = renderToStaticMarkup(<FieldSetupFields setup={setup} update={() => {}} field={{ ...field, isIdNumber: true }} keyUsers={[]} typeChoices={textTypes} hasAnswers={false} />);
    expect(html.indexOf(ID_NUMBER_KEPT_NOTE)).toBeLessThan(html.indexOf(">Behaviour<"));
  });
});
