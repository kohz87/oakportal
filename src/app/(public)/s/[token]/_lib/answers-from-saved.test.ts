import { describe, expect, it } from "vitest";
import { answersFromSaved } from "./answers-from-saved";
import { answersToSaved } from "./answers-to-saved";
import type { SigningAnswers } from "./signing-model";

const png = "data:image/png;base64,AAAA";
const base: SigningAnswers = { fields: { a: "", c: "" }, signature: "", initials: "" };

describe("answersFromSaved", () => {
  it("restores what answersToSaved wrote", () => {
    const answers: SigningAnswers = { fields: { a: "Kopi Lane", c: "on" }, signature: png, initials: png };
    expect(answersFromSaved(JSON.stringify(answersToSaved(answers)), base)).toEqual(answers);
  });

  it("restores an answer the old page saved for a checkbox", () => {
    expect(answersFromSaved(JSON.stringify({ "field-c": "on" }), base).fields.c).toBe("on");
  });

  it("ignores a value for an id the page does not have, a number, a picture that is not a PNG, and bad JSON", () => {
    const raw = JSON.stringify({ "field-zz": "x", "field-a": 3, signature: "https://example.test/x.png" });
    expect(answersFromSaved(raw, base)).toEqual(base);
    expect(answersFromSaved("{", base)).toBe(base);
    expect(answersFromSaved(null, base)).toBe(base);
  });
});
