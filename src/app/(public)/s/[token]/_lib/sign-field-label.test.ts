import { describe, expect, it } from "vitest";
import { signFieldLabel } from "./sign-field-label";

describe("signFieldLabel", () => {
  it("keeps a label the sender gave", () => {
    expect(signFieldLabel("SIGNATURE", "Sign here")).toBe("Sign here");
  });
  it("names an unlabelled field by its kind", () => {
    expect(signFieldLabel("SIGNATURE", null)).toBe("Signature");
    expect(signFieldLabel("DATE_SIGNED", "  ")).toBe("Date signed");
  });
  it("calls an unnamed tick box a confirmation", () => {
    expect(signFieldLabel("CHECKBOX", null)).toBe("Confirmation");
  });
  it("falls back to Field for an unknown kind", () => {
    expect(signFieldLabel("SOMETHING", null)).toBe("Field");
  });
});
