import { describe, expect, it } from "vitest";
import type { ContactFormValues } from "./read-contact-form";
import { toDetailInputs } from "./to-detail-inputs";

const base: ContactFormValues = {
  contactId: "",
  contactType: "INDIVIDUAL",
  fullName: "Mei Ling Tan",
  nationality: "",
  identificationType: "",
  idNumber: "",
  email: "",
  phone: "",
  purposes: ["Finance matters"],
};

describe("toDetailInputs", () => {
  it("returns nothing when no email or phone is typed", () => {
    expect(toDetailInputs(base)).toEqual([]);
  });

  it("returns an email and a phone detail, each marked primary and carrying the purposes", () => {
    const inputs = toDetailInputs({ ...base, email: "mei.ling@example.test", phone: "+65 6123 4567" });
    expect(inputs).toEqual([
      { detailType: "EMAIL", value: "mei.ling@example.test", purposes: ["Finance matters"], isPrimary: true },
      { detailType: "PHONE", value: "+65 6123 4567", purposes: ["Finance matters"], isPrimary: true },
    ]);
  });
});
