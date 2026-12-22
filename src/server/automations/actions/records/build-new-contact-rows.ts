import type { ProposalFieldRow } from "@/server/forms/to-proposal-field-rows";
import { NEW_CONTACT_PREFIX } from "@/server/intake/appliers/new-contact-field-keys";

// The rows that propose a new contact: name, email and, when given, the ID number as stored. A new contact needs a name; without one
// there are no rows. Nothing here is written to the contact list: a person accepts the contact in intake.
export function buildNewContactRows(input: { respondentName: string | null; respondentEmail: string | null; idNumber: unknown }): ProposalFieldRow[] {
  const name = input.respondentName?.trim() ?? "";
  if (name === "") return [];
  const rows: ProposalFieldRow[] = [{ fieldKey: NEW_CONTACT_PREFIX + "fullName", label: "New contact name", currentValue: null, incomingValue: name }];
  const email = input.respondentEmail?.trim() ?? "";
  if (email !== "") rows.push({ fieldKey: NEW_CONTACT_PREFIX + "email", label: "New contact email", currentValue: null, incomingValue: email });
  // Only the stored form is taken over ({ masked, encrypted }); a clear number is never copied into an intake row.
  const stored = input.idNumber as { encrypted?: unknown } | null | undefined;
  if (typeof stored?.encrypted === "string") {
    rows.push({ fieldKey: NEW_CONTACT_PREFIX + "idNumber", label: "New contact ID number", currentValue: null, incomingValue: stored });
  }
  return rows;
}
