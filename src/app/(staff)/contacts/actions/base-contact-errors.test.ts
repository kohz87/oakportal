import { describe, expect, it } from "vitest";
import { baseContactErrors } from "./base-contact-errors";
import type { ContactFormValues } from "./read-contact-form";

const values = (patch: Partial<ContactFormValues>): ContactFormValues => ({
  contactId: "", contactType: "INDIVIDUAL", fullName: "Mei Tan", nationality: "", identificationType: "NRIC", idNumber: "", email: "", phone: "", purposes: [], ...patch,
});

describe("baseContactErrors", () => {
  it("flags a bad NRIC on the first submit, even while the name is also missing", () => {
    const errors = baseContactErrors(values({ fullName: "", idNumber: "X123" }));
    expect(errors.fullName?.length).toBeGreaterThan(0);
    expect(errors.idNumber?.[0]).toMatch(/does not look right/);
  });
  it("asks for the ID type when a number has none, while another field is wrong", () => {
    const errors = baseContactErrors(values({ fullName: "", identificationType: "", idNumber: "S1234567D" }));
    expect(errors.identificationType).toEqual(["Choose the ID type for this number."]);
  });
  it("says each message once", () => {
    const errors = baseContactErrors(values({ idNumber: "X123" }));
    expect(errors.idNumber).toHaveLength(1);
  });
  it("is empty for a good contact", () => {
    expect(baseContactErrors(values({}))).toEqual({});
  });
});
