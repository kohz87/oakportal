import { describe, expect, it } from "vitest";
import type { ContactFormValues } from "./read-contact-form";
import { toCreateInput } from "./to-create-input";

const base: ContactFormValues = {
  contactId: "",
  contactType: "INDIVIDUAL",
  fullName: "Mei Ling Tan",
  nationality: "",
  identificationType: "",
  idNumber: "",
  email: "",
  phone: "",
  purposes: [],
};

describe("toCreateInput", () => {
  it("leaves out blank optional fields", () => {
    expect(toCreateInput(base)).toEqual({ contactType: "INDIVIDUAL", fullName: "Mei Ling Tan" });
  });

  it("copies the name to the corporate fields for a company and takes UEN from the ID number", () => {
    const input = toCreateInput({
      ...base,
      contactType: "CORPORATE",
      fullName: "Harbourline Logistics Pte Ltd",
      identificationType: "UEN",
      idNumber: "201900001Z",
    });
    expect(input.corporateName).toBe("Harbourline Logistics Pte Ltd");
    expect(input.corporateUen).toBe("201900001Z");
    expect(input.identificationType).toBe("UEN");
  });

  it("does not set a UEN for a person", () => {
    const input = toCreateInput({ ...base, identificationType: "NRIC", idNumber: "S1234567D" });
    expect(input.corporateUen).toBeUndefined();
    expect(input.idNumber).toBe("S1234567D");
  });
});
