import { describe, expect, it } from "vitest";
import { insertNameAt } from "./insert-name-at";

describe("insertNameAt", () => {
  it("adds the name in square brackets at the end when there is no cursor", () => {
    expect(insertNameAt("[form_title]", "submission_id", null, null)).toEqual({ text: "[form_title][submission_id]", caret: 27 });
  });

  it("works on an empty box", () => {
    expect(insertNameAt("", "name", null, null)).toEqual({ text: "[name]", caret: 6 });
  });

  it("puts the name at the cursor, with no spaces added", () => {
    expect(insertNameAt("ab", "x", 1, 1)).toEqual({ text: "a[x]b", caret: 4 });
  });

  it("replaces the selected text", () => {
    expect(insertNameAt("Hello world", "name", 6, 11)).toEqual({ text: "Hello [name]", caret: 12 });
  });

  it("takes the selection ends in either order", () => {
    expect(insertNameAt("abcd", "x", 3, 1)).toEqual({ text: "a[x]d", caret: 4 });
  });

  it("keeps a cursor outside the text inside it", () => {
    expect(insertNameAt("ab", "x", 9, null)).toEqual({ text: "ab[x]", caret: 5 });
  });
});
