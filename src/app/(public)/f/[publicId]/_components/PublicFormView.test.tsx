import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormPageForm } from "../_lib/form-page-state";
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

  it("never shows the staff note on the public page", () => {
    expect(renderToStaticMarkup(<PublicFormView form={form} />)).not.toContain("Staff note:");
  });
});
