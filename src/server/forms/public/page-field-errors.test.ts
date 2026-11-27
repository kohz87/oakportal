import { describe, expect, it } from "vitest";
import { pageFieldErrors } from "./page-field-errors";
import type { PublicFormField } from "./public-form-view";

function field(key: string, over: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: key, key, type: "SHORT_TEXT", label: key, helpText: null, placeholder: null, isRequired: true,
    hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...over,
  };
}

describe("pageFieldErrors", () => {
  it("flags an unanswered required question", () => {
    expect(pageFieldErrors([field("a"), field("b")], { a: "x" }, [])).toEqual({ b: "This question is required." });
  });
  it("flags a choice that is not on the list", () => {
    const pick = field("c", { type: "DROPDOWN", options: [{ value: "Yes", label: "Yes" }] });
    expect(pageFieldErrors([pick], { c: "Maybe" }, [])).toEqual({ c: "Choose one of the options." });
  });
  it("counts a file kept on the draft as answered", () => {
    expect(pageFieldErrors([field("f", { type: "FILE_UPLOAD" })], {}, ["f"])).toEqual({});
  });
  it("still asks for a required question whose condition is met", () => {
    const shown = field("d", { condition: { fieldKey: "a", equals: "yes" } });
    expect(pageFieldErrors([field("a"), shown], { a: "yes" }, [])).toEqual({ d: "This question is required." });
    expect(pageFieldErrors([field("a"), shown], { a: "no" }, [])).toEqual({});
  });
  it("counts an ID number kept encrypted on the draft as answered", () => {
    const id = field("n", { isIdNumber: true });
    expect(pageFieldErrors([id, field("a")], { n: { masked: "****567D", encrypted: "x" } }, [])).toEqual({ a: "This question is required." });
  });
  it("is empty when everything is fine", () => {
    expect(pageFieldErrors([field("a")], { a: "ok" }, [])).toEqual({});
  });
});
