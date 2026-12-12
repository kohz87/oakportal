import { describe, expect, it } from "vitest";
import { isFieldDone } from "./is-field-done";
import type { SigningAnswers } from "./signing-model";

const none: SigningAnswers = { fields: {}, signature: "", initials: "" };
const picture = "data:image/png;base64,AAAA";

describe("isFieldDone", () => {
  it("is done for a signature only when there is a signature picture", () => {
    expect(isFieldDone({ id: "s", type: "SIGNATURE" }, none)).toBe(false);
    expect(isFieldDone({ id: "s", type: "SIGNATURE" }, { ...none, signature: picture })).toBe(true);
  });

  it("does not count a signature as the initials", () => {
    expect(isFieldDone({ id: "i", type: "INITIALS" }, { ...none, signature: picture })).toBe(false);
    expect(isFieldDone({ id: "i", type: "INITIALS" }, { ...none, initials: picture })).toBe(true);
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
