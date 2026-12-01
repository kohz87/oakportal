import { describe, expect, it } from "vitest";
import { isConfirmedMatch } from "./is-confirmed-match";
import type { ContactFormValues } from "./read-contact-form";

const values: ContactFormValues = {
  contactId: "", contactType: "CORPORATE", fullName: "Kopi Lane Pte Ltd", nationality: "", identificationType: "UEN", idNumber: "",
  email: "accounts@kopi.example", phone: "", purposes: [],
};
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
const warned = { warnedName: "Kopi Lane Pte Ltd", warnedEmail: "accounts@kopi.example", warnedPhone: "" };

describe("isConfirmedMatch", () => {
  it("honours Create anyway only for the name, email and phone the warning was about", () => {
    expect(isConfirmedMatch(form({ confirmPossibleMatch: "yes", ...warned }), values)).toBe(true);
    expect(isConfirmedMatch(form({ confirmPossibleMatch: "yes", ...warned, warnedName: "Kopi Lane" }), values)).toBe(false);
    expect(isConfirmedMatch(form({ confirmPossibleMatch: "yes", ...warned, warnedEmail: "other@kopi.example" }), values)).toBe(false);
    expect(isConfirmedMatch(form({ confirmPossibleMatch: "yes", ...warned, warnedPhone: "+65 6123 4567" }), values)).toBe(false);
  });
  it("needs Create anyway to have been pressed, and the warned values to be sent", () => {
    expect(isConfirmedMatch(form({ ...warned }), values)).toBe(false);
    expect(isConfirmedMatch(form({ confirmPossibleMatch: "yes" }), values)).toBe(false);
  });
});
