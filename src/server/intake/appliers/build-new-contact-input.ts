import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { ValidationError } from "@/lib/errors";
import { readIdNumberValue } from "../read-id-number-value";
import type { FieldForApply } from "./intake-applier";
import { NEW_CONTACT_PREFIX } from "./new-contact-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { buildContactPatch } from "./build-contact-patch";

// The input createContact takes, built only from accepted fields: the newContact. ones, plus any mapped contact. fields of the same
// item (a newContact. value wins). The proposal's own changes are never read. The ID number is
// decrypted here, after a person accepted it, and only when it passes the NRIC or FIN check (that gives its type).
export function buildNewContactInput(fields: readonly FieldForApply[]): Record<string, unknown> {
  const fullName = readAcceptedValue(fields, NEW_CONTACT_PREFIX + "fullName");
  if (typeof fullName !== "string" || fullName.trim() === "") {
    throw new ValidationError("Accept the new contact's name to create the contact.");
  }
  const mapped = Object.fromEntries(Object.entries(buildContactPatch(fields)).filter(([, value]) => value !== null && value !== ""));
  const input: Record<string, unknown> = { contactType: "INDIVIDUAL", ...mapped, fullName: fullName.trim(), details: [] };
  const email = readAcceptedValue(fields, NEW_CONTACT_PREFIX + "email");
  if (typeof email === "string" && email.trim() !== "") input.details = [{ detailType: "EMAIL", value: email.trim() }];
  const idValue = readAcceptedValue(fields, NEW_CONTACT_PREFIX + "idNumber") ?? readAcceptedValue(fields, "contact.idNumber");
  if (idValue !== undefined) {
    const idNumber = normalizeIdNumber(readIdNumberValue(idValue));
    const identificationType = checkNricFin(idNumber);
    if (!identificationType) {
      throw new ValidationError("This ID number does not pass the NRIC or FIN check. Reject it and enter the number again.");
    }
    input.idNumber = idNumber;
    input.identificationType = identificationType;
  }
  return input;
}
