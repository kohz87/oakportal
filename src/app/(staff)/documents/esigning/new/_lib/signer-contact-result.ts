import type { SignerContactOutcome } from "@/server/esigning/save-signer-contact";
import type { ActionResult } from "../../../../_shared/action-result";
import { notSavedNote } from "./not-saved-note";

// What to say after saving a signer to Contacts: the contact id to use, a refusal (nothing added), or a note (added anyway).
// Names of other contacts are shown only when the server gave one.
export function signerContactResult(result: ActionResult<{ outcome: SignerContactOutcome }> | null): { contactId: string | null; refused: string | null; note: string | null } {
  // The person is added whatever happens to the save, so a failure says that first.
  if (result === null) return { contactId: null, refused: null, note: notSavedNote() };
  if (!result.ok) return { contactId: null, refused: null, note: notSavedNote(result.error) };
  const outcome = result.outcome;
  if (outcome.kind === "saved") return { contactId: outcome.contactId, refused: null, note: null };
  if (outcome.kind === "existing") {
    const who = outcome.name
      ? outcome.name + " is already in Contacts with this email, so this signer was linked to that contact."
      : "This email is already in Contacts, so this signer was linked to that contact.";
    return { contactId: outcome.contactId, refused: null, note: who };
  }
  if (outcome.kind === "already-signer") {
    return { contactId: null, refused: outcome.name ? outcome.name + " is already a signer." : "This person is already a signer.", note: null };
  }
  const note = outcome.name
    ? "That email belongs to " + outcome.name + " in Contacts, so nothing was saved there."
    : "Added to this envelope. Nothing was saved to Contacts.";
  return { contactId: null, refused: null, note };
}
