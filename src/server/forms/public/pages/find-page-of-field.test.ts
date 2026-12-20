import { describe, expect, it } from "vitest";
import type { PublicFormField } from "../public-form-view";
import type { FormPage } from "./plan-form-pages";
import { findPageOfField } from "./find-page-of-field";

function field(key: string, type = "SHORT_TEXT"): PublicFormField {
  return { id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [] };
}

const PAGES: FormPage[] = [
  { key: null, title: null, fields: [field("name")], visible: true },
  { key: "p2", title: "Staff", fields: [field("staff_intro", "PARAGRAPH"), field("staff")], visible: true },
];

describe("findPageOfField", () => {
  it("finds the page that holds a question", () => {
    expect(findPageOfField(PAGES, "staff")).toBe(1);
    expect(findPageOfField(PAGES, "name")).toBe(0);
  });
  it("returns null for a key that is on no page", () => {
    expect(findPageOfField(PAGES, "missing")).toBeNull();
  });
  it("finds the page of a static block", () => {
    expect(findPageOfField(PAGES, "staff_intro")).toBe(1);
  });
  it("maps a repeat entry's error key to its section's page", () => {
    expect(findPageOfField(PAGES, "staff#2")).toBe(1);
  });
});
