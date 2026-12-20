import { describe, expect, it } from "vitest";
import type { PublicFormField } from "../public-form-view";
import { readPostScope } from "./read-post-scope";

function field(key: string, type = "SHORT_TEXT"): PublicFormField {
  return { id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [] };
}
const FIELDS = [field("intro", "PARAGRAPH"), field("name"), field("pg2", "PAGE_BREAK"), field("email"), field("phone")];

function form(pairs: [string, string][]): FormData {
  const data = new FormData();
  for (const [name, value] of pairs) data.append(name, value);
  return data;
}

describe("readPostScope", () => {
  it("a post without a scope is a whole-form post", () => {
    expect(readPostScope(form([]), FIELDS)).toEqual({ kind: "all" });
  });
  it("a page post gives its fields in form order", () => {
    const scope = readPostScope(form([["scope", "page"], ["page", "pg2"], ["pageKeys", "phone,email"]]), FIELDS);
    expect(scope).toEqual({ kind: "page", pageKey: "pg2", keys: ["email", "phone"], fields: [FIELDS[3], FIELDS[4]] });
  });
  it("drops unknown and static keys", () => {
    const scope = readPostScope(form([["scope", "page"], ["pageKeys", "name,intro,forged,"]]), FIELDS);
    expect(scope).toMatchObject({ kind: "page", keys: ["name"] });
  });
  it("a page post with only bad keys stays a page post with no keys, never a whole-form post that would blank the other pages", () => {
    expect(readPostScope(form([["scope", "page"], ["page", "pg2"], ["pageKeys", "forged,intro"]]), FIELDS)).toEqual({ kind: "page", pageKey: "pg2", keys: [], fields: [] });
  });
  it("a page with no question on it (a blank list) is that page with no keys, not a whole-form post", () => {
    expect(readPostScope(form([["scope", "page"], ["page", "pg2"], ["pageKeys", ""]]), FIELDS)).toEqual({ kind: "page", pageKey: "pg2", keys: [], fields: [] });
  });
  it("a review post is a review", () => {
    expect(readPostScope(form([["scope", "review"]]), FIELDS)).toEqual({ kind: "review" });
  });
  it("a very long list is capped at the form's real keys", () => {
    const list = Array.from({ length: 500 }, () => "name").join(",");
    const scope = readPostScope(form([["scope", "page"], ["pageKeys", list]]), FIELDS);
    expect(scope.kind === "page" ? scope.keys : []).toEqual(["name"]);
  });
});

describe("readPostScope with a repeating section", () => {
  it("carries the section's markers in fields, not in keys, so its entries are read as entries", () => {
    const rs = field("rs", "PAGE_BREAK");
    const re = field("re", "PAGE_BREAK");
    const start = { ...rs, inputType: "repeat_start" } as PublicFormField;
    const end = { ...re, inputType: "repeat_end" } as PublicFormField;
    const all = [field("a"), field("pg2", "PAGE_BREAK"), start, field("dir"), end, field("z")];
    const scope = readPostScope(form([["scope", "page"], ["pageKeys", "dir"]]), all);
    expect(scope).toMatchObject({ kind: "page", keys: ["dir"] });
    if (scope.kind === "page") expect(scope.fields.map((f) => f.key)).toEqual(["rs", "dir", "re"]);
  });
});
