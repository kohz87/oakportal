import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormPageForm } from "../_lib/form-page-state";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { PublicFormView } from "./PublicFormView";

const field = (key: string, type: string, label: string) => ({
  id: key,
  key,
  type,
  label,
  helpText: null,
  placeholder: null,
  isRequired: false,
  hideLabel: false,
  isReadOnly: false,
  isIdNumber: false,
  condition: null,
  options: [],
  conditionUnsupported: true,
});

const form: PublicFormPageForm = {
  publicId: "pub-made-up-1",
  title: "Kopi Lane intake",
  description: null,
  canSave: false,
  fields: [field("company", "SHORT_TEXT", "Company"), field("notes", "PARAGRAPH", "Notes")],
  answers: {},
  storedFiles: [],
  draftToken: null,
  linkToken: null,
  submitToken: "preview",
  notice: null,
  fieldErrors: {},
  resumeUrl: null,
  storedIdKeys: [],
};

describe("PublicFormView condition warning", () => {
  it("shows the staff note on each affected question in the staff preview only", () => {
    const html = renderToStaticMarkup(<PublicFormView form={form} preview />);
    expect(html.split("Staff note:").length - 1).toBe(2);
  });

  it("shows a rule in plain words in the staff preview only", () => {
    const ruled = { ...form, fields: [{ ...field("detail", "SHORT_TEXT", "Detail"), conditionUnsupported: false, ruleSummary: "Shown when 'Kind' has an answer" }] };
    expect(renderToStaticMarkup(<PublicFormView form={ruled} preview />)).toContain("Staff note: Shown when");
    expect(renderToStaticMarkup(<PublicFormView form={ruled} />)).not.toContain("Staff note:");
  });

  it("never shows the staff note on the public page", () => {
    expect(renderToStaticMarkup(<PublicFormView form={form} />)).not.toContain("Staff note:");
  });
});

describe("PublicFormView show or hide rules", () => {
  const option = { value: "Private", label: "Private" };
  const plain = (key: string, type: string, over: Record<string, unknown> = {}) => ({ ...field(key, type, key), conditionUnsupported: false, ...over });
  const ruled = plain("detail", "SHORT_TEXT", { requiredMark: true, condition: { fieldKey: "kind", operator: "equals", value: "Private" } });
  const rules: PublicFormPageForm = {
    ...form,
    fields: [
      plain("kind", "SINGLE_CHOICE", { options: [option] }),
      plain("list", "MULTIPLE_CHOICE", { options: [option] }),
      plain("pick", "DROPDOWN", { options: [option] }),
      plain("long", "LONG_TEXT"),
      plain("file", "FILE_UPLOAD"),
      ruled,
    ],
  };

  it("wraps only a question with a rule, and keeps its required star without the browser requiring it", () => {
    const html = renderToStaticMarkup(<PublicFormView form={rules} />);
    expect(html).toContain('<fieldset role="none" class="pub-rule" data-rule-key="detail">');
    expect(html.split("data-rule-key").length - 1).toBe(1);
    expect(html).toContain("detail<span aria-hidden=\"true\"> *</span>");
    expect(html).not.toContain("required=");
  });

  it("adds no wrapper in the staff preview", () => {
    expect(renderToStaticMarkup(<PublicFormView form={rules} preview />)).not.toContain("data-rule-key");
  });

  it("names every control as the rules script reads it", () => {
    const html = renderToStaticMarkup(<PublicFormView form={rules} />);
    for (const key of ["kind", "list", "pick", "long", "detail"]) expect(html).toContain('name="' + answerInputName(key) + '"');
    expect(html).toContain('name="' + fileInputName("file") + '"');
  });
});
