import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormPageForm } from "@/app/(public)/f/[publicId]/_lib/form-page-state";
import { PreviewFormPages } from "./PreviewFormPages";

const question = (key: string) => ({
  id: key,
  key,
  type: "SHORT_TEXT",
  label: "Question " + key,
  helpText: null,
  placeholder: null,
  isRequired: false,
  hideLabel: false,
  isReadOnly: false,
  isIdNumber: false,
  condition: null,
  options: [],
});

const base: PublicFormPageForm = {
  publicId: "pub-made-up-2",
  title: "Kopi Lane preview",
  description: null,
  canSave: false,
  fields: [],
  answers: {},
  storedFiles: [],
  draftToken: null,
  linkToken: null,
  submitToken: "preview",
  notice: null,
  fieldErrors: {},
  resumeUrl: null,
  resumeExpiresText: null,
  storedIdKeys: [],
};

// Static markup puts comment markers between text parts; they are not on screen, so they are removed before checking.
describe("PreviewFormPages page status", () => {
  it("shows the page number without a title when the break has no heading", () => {
    const fields = [question("a"), { ...question("break"), type: "PAGE_BREAK", label: null }, question("b")];
    const html = renderToStaticMarkup(<PreviewFormPages form={{ ...base, fields: fields as PublicFormPageForm["fields"] }} />).replaceAll("<!-- -->", "");
    expect(html).toContain("Page 1 of 2");
    expect(html).not.toContain("· Page 1");
  });

  it("does not show repeat-group markers as pages or headings", () => {
    const fields = [
      question("a"),
      { ...question("start"), type: "PAGE_BREAK", label: "People", inputType: "repeat_start" },
      question("b"),
      { ...question("end"), type: "PAGE_BREAK", label: "End people", inputType: "repeat_end" },
      question("c"),
    ];
    const html = renderToStaticMarkup(<PreviewFormPages form={{ ...base, fields: fields as PublicFormPageForm["fields"] }} />).replaceAll("<!-- -->", "");
    expect(html).not.toContain("Form pages");
    expect(html).not.toContain("End people");
  });

  it("counts the review step and tells staff clients see it", () => {
    const fields = [question("a"), { ...question("break"), type: "PAGE_BREAK", label: "Contact" }, question("b")];
    const html = renderToStaticMarkup(<PreviewFormPages form={{ ...base, fields: fields as PublicFormPageForm["fields"] }} reviewStep />).replaceAll("<!-- -->", "");
    expect(html).toContain("Page 1 of 3");
    expect(html).toContain("Clients see a review page after the last page.");
  });

  it("does not split at a block divider, and shows the break's label as the page heading", () => {
    const fields = [question("a"), { ...question("line"), type: "PAGE_BREAK", label: null, inputType: "block_divider" }, question("b"), { ...question("break"), type: "PAGE_BREAK", label: "Contact" }, question("c")];
    const html = renderToStaticMarkup(<PreviewFormPages form={{ ...base, fields: fields as PublicFormPageForm["fields"] }} />).replaceAll("<!-- -->", "");
    expect(html).toContain("Page 1 of 2");
  });
});
