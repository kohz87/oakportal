import { describe, expect, it } from "vitest";
import { contactChangeText } from "./contact-change-text";

const before = { fullName: "Mei Tan", contactType: "INDIVIDUAL", nationality: null, identificationType: "NRIC" };

describe("contactChangeText", () => {
  it("shows Name: old → new", () => {
    expect(contactChangeText(before, { ...before, fullName: "Mei Ling Tan" }, false)).toBe("Name: Mei Tan → Mei Ling Tan");
  });
  it("lists only what changed, in words", () => {
    const text = contactChangeText(before, { ...before, nationality: "Singapore", contactType: "CORPORATE", identificationType: "UEN" }, false);
    expect(text).toBe("Type: Individual → Corporate; Nationality: not set → Singapore; ID type: NRIC → UEN");
  });
  it("never shows the ID number, only that it changed", () => {
    expect(contactChangeText(before, before, true)).toBe("ID number changed");
  });
  it("is empty when nothing visible changed", () => {
    expect(contactChangeText(before, before, false)).toBe("");
  });
  it("shortens a very long name", () => {
    const long = "A".repeat(200);
    expect(contactChangeText(before, { ...before, fullName: long }, false).length).toBeLessThan(100);
  });
});
