import { describe, expect, it } from "vitest";
import type { ContactFormValues } from "./read-contact-form";
import { toUpdateInput } from "./to-update-input";

const base: ContactFormValues = {
  contactId: "c1",
  contactType: "INDIVIDUAL",
  fullName: "Mei Ling Tan",
  nationality: "",
  identificationType: "",
  idNumber: "",
  email: "",
  phone: "",
  purposes: [],
};

describe("toUpdateInput", () => {
  it("keeps blank nationality so it can be cleared, and sends no ID fields when none are typed", () => {
    const input = toUpdateInput(base);
    expect(input).toEqual({
      contactId: "c1",
      fullName: "Mei Ling Tan",
      nationality: "",
      corporateName: "",
      contactType: "INDIVIDUAL",
    });
    expect(input).not.toHaveProperty("idNumber");
    expect(input).not.toHaveProperty("identificationType");
    expect(input).not.toHaveProperty("corporateUen");
  });

  it("sends the ID type and number only when typed", () => {
    const input = toUpdateInput({ ...base, identificationType: "FIN", idNumber: "G1234567N" });
    expect(input.identificationType).toBe("FIN");
    expect(input.idNumber).toBe("G1234567N");
  });

  it("does not wipe a company's stored UEN when the number is left blank", () => {
    const input = toUpdateInput({ ...base, contactType: "CORPORATE", identificationType: "UEN", idNumber: "" });
    expect(input).not.toHaveProperty("corporateUen");
  });

  it("writes the UEN when a company types a new one", () => {
    const input = toUpdateInput({ ...base, contactType: "CORPORATE", identificationType: "UEN", idNumber: "201900001Z" });
    expect(input.corporateUen).toBe("201900001Z");
  });
});
