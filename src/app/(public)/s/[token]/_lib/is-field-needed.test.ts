import { describe, expect, it } from "vitest";
import { isFieldNeeded } from "./is-field-needed";

describe("isFieldNeeded", () => {
  it("always needs a signature or initials, even when optional", () => {
    expect(isFieldNeeded({ type: "SIGNATURE", required: false })).toBe(true);
    expect(isFieldNeeded({ type: "INITIALS", required: false })).toBe(true);
  });

  it("never needs a date, even when required", () => {
    expect(isFieldNeeded({ type: "DATE_SIGNED", required: true })).toBe(false);
  });

  it("follows the required flag for text and checkboxes", () => {
    expect(isFieldNeeded({ type: "TEXT", required: false })).toBe(false);
    expect(isFieldNeeded({ type: "CHECKBOX", required: true })).toBe(true);
  });
});
