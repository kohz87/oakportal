import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { FormPage } from "@/server/forms/public/pages/plan-form-pages";
import { buildReviewSections } from "./build-review-sections";

function field(key: string, type = "SHORT_TEXT", label: string | null = key): PublicFormField {
  return { id: key, key, type, label, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [] };
}
const href = (key: string | null) => "/f/x" + (key ? "?page=" + key : "");

describe("buildReviewSections", () => {
  it("leaves out hidden questions and shows Not provided for a blank one", () => {
    const pages: FormPage[] = [{ key: null, title: "About", fields: [field("name", "SHORT_TEXT", "Name"), field("email"), field("secret")], visible: true }];
    const [section] = buildReviewSections(pages, new Set(["secret"]), { name: "Ann" }, [], href);
    expect(section.entries).toEqual([
      { key: "name", label: "Name", value: "Ann", blank: false },
      { key: "email", label: "email", value: "Not provided", blank: true },
    ]);
  });

  it("shows an uploaded file by its name", () => {
    const pages: FormPage[] = [{ key: null, title: "Files", fields: [field("cv", "FILE_UPLOAD", "CV")], visible: true }];
    const [section] = buildReviewSections(pages, new Set(), {}, [{ uploadId: "u", fieldKey: "cv", fileId: "f", name: "cv.pdf", sizeBytes: 1000 }], href);
    expect(section.entries[0].value).toBe("cv.pdf");
  });

  it("shows an ID number as its mask only", () => {
    const pages: FormPage[] = [{ key: null, title: "ID", fields: [field("nric", "SHORT_TEXT", "ID number")], visible: true }];
    const [section] = buildReviewSections(pages, new Set(), { nric: { masked: "S****123A", encrypted: "x" } }, [], href);
    expect(section.entries[0].value).toBe("S****123A");
  });

  it("a page with only text on it has no card, and the later pages keep their numbers", () => {
    const pages: FormPage[] = [
      { key: null, title: null, fields: [field("intro", "PARAGRAPH")], visible: true },
      { key: "p2", title: null, fields: [field("b")], visible: true },
    ];
    const sections = buildReviewSections(pages, new Set(), {}, [], href);
    expect(sections.map((s) => s.title)).toEqual(["Page 2"]);
  });

  it("names an unlabelled question in plain words, never by its key", () => {
    const pages: FormPage[] = [{ key: null, title: null, fields: [field("internal_key_7", "SHORT_TEXT", null)], visible: true }];
    expect(buildReviewSections(pages, new Set(), {}, [], href)[0].entries[0].label).toBe("Untitled question");
  });

  it("uses Page N when a page has no title, and links to the page", () => {
    const pages: FormPage[] = [
      { key: null, title: null, fields: [field("a")], visible: true },
      { key: "p2", title: null, fields: [field("b")], visible: true },
    ];
    const sections = buildReviewSections(pages, new Set(), {}, [], href);
    expect(sections.map((s) => s.title)).toEqual(["Page 1", "Page 2"]);
    expect(sections[1].href).toBe("/f/x?page=p2");
  });

  it("skips pages with no visible field", () => {
    const pages: FormPage[] = [{ key: "p2", title: "Hidden", fields: [field("a")], visible: false }];
    expect(buildReviewSections(pages, new Set(), {}, [], href)).toEqual([]);
  });

  it("shows each entry of a repeating section as one line of its own, with the person's answers together", () => {
    const marker = (key: string, inputType: string, validation?: unknown) => ({ ...field(key, "PAGE_BREAK"), inputType, validation }) as PublicFormField;
    const pages: FormPage[] = [{
      key: null, title: "People", visible: true,
      fields: [marker("dirs", "repeat_start", { repeatItemLabel: "Director" }), field("name", "SHORT_TEXT", "Name"), field("role", "SHORT_TEXT", "Role"), marker("dirs_end", "repeat_end"), field("after", "SHORT_TEXT", "After")],
    }];
    const [section] = buildReviewSections(pages, new Set(), { name: ["Ann", "Bo"], role: ["Chair", ""], after: "x" }, [], href);
    expect(section.entries).toEqual([
      { key: "dirs#0", label: "Director 1", value: "Name: Ann\nRole: Chair", blank: false },
      { key: "dirs#1", label: "Director 2", value: "Name: Bo", blank: false },
      { key: "after", label: "After", value: "x", blank: false },
    ]);
  });
});
