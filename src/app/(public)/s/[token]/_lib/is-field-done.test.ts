import { describe, expect, it } from "vitest";
import { isFieldDone } from "./is-field-done";
import type { SigningAnswers } from "./signing-model";

const none: SigningAnswers = { fields: {}, signature: "", initials: "" };
const picture = "data:image/png;base64,AAAA";

describe("isFieldDone", () => {
  it("is done for a signature box only when the picture has been applied to that box", () => {
    expect(isFieldDone({ id: "s", type: "SIGNATURE" }, none)).toBe(false);
    expect(isFieldDone({ id: "s", type: "SIGNATURE" }, { ...none, signature: picture })).toBe(false);
    expect(isFieldDone({ id: "s", type: "SIGNATURE" }, { ...none, fields: { s: "on" } })).toBe(false);
    expect(isFieldDone({ id: "s", type: "SIGNATURE" }, { ...none, signature: picture, fields: { s: "on" } })).toBe(true);
    expect(isFieldDone({ id: "s2", type: "SIGNATURE" }, { ...none, signature: picture, fields: { s: "on" } })).toBe(false);
  });

  it("does not count a signature as the initials", () => {
    const applied = { ...none, fields: { i: "on" } };
    expect(isFieldDone({ id: "i", type: "INITIALS" }, { ...applied, signature: picture })).toBe(false);
    expect(isFieldDone({ id: "i", type: "INITIALS" }, { ...applied, initials: picture })).toBe(true);
  });

  it("is done for a checkbox only when it is ticked", () => {
    expect(isFieldDone({ id: "c", type: "CHECKBOX" }, { ...none, fields: { c: "on" } })).toBe(true);
    expect(isFieldDone({ id: "c", type: "CHECKBOX" }, { ...none, fields: { c: "" } })).toBe(false);
  });

  it("is always done for a date, because the server writes it", () => {
    expect(isFieldDone({ id: "d", type: "DATE_SIGNED" }, none)).toBe(true);
  });

  it("is not done for text that is only spaces", () => {
    expect(isFieldDone({ id: "t", type: "TEXT" }, { ...none, fields: { t: "   " } })).toBe(false);
    expect(isFieldDone({ id: "t", type: "TEXT" }, { ...none, fields: { t: " Mei Ling " } })).toBe(true);
    expect(isFieldDone({ id: "t", type: "TEXT" }, none)).toBe(false);
  });
});
