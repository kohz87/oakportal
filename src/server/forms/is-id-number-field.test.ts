import { describe, expect, it } from "vitest";
import { isIdNumberField } from "./is-id-number-field";

describe("isIdNumberField", () => {
  it("is decided by the mapping first", () => {
    expect(isIdNumberField({ type: "SHORT_TEXT", key: "x", label: "Something", options: { mapTo: "contact.idNumber" } })).toBe(true);
  });

  it("treats a short text question named for an ID as an ID number even when unmapped", () => {
    expect(isIdNumberField({ type: "SHORT_TEXT", key: "nric_or_fin", label: "NRIC, FIN or passport number", options: null })).toBe(true);
  });

  it("recognises the common ways of labelling an ID number question", () => {
    for (const label of ["Identification Number", "ID No.", "IC No", "Identity no", "UIN", "ID number"]) {
      expect(isIdNumberField({ type: "SHORT_TEXT", key: "q1", label, options: null }), label).toBe(true);
    }
    expect(isIdNumberField({ type: "SHORT_TEXT", key: "id_no", label: null, options: null })).toBe(true);
    expect(isIdNumberField({ type: "SHORT_TEXT", key: "q1", label: "Invoice number", options: null })).toBe(false);
    for (const label of ["Name as per IC", "Address as per IC", "Date of issue of IC"]) {
      expect(isIdNumberField({ type: "SHORT_TEXT", key: "q2", label, options: null }), label).toBe(false);
    }
    expect(isIdNumberField({ type: "SHORT_TEXT", key: "q1", label: "Idea", options: null })).toBe(false);
  });

  it("does not treat a file upload named for a passport as an ID number", () => {
    expect(isIdNumberField({ type: "FILE_UPLOAD", key: "passport_image", label: "Passport image", options: null })).toBe(false);
  });
});
