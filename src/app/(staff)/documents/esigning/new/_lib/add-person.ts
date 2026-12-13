import type { SignerContactOutcome } from "@/server/esigning/save-signer-contact";
import type { ActionResult } from "../../../../_shared/action-result";
import { notSavedNote } from "./not-saved-note";
import { signerContactResult } from "./signer-contact-result";
import type { SignerSource } from "./signer-source-types";

export interface AddPersonResult {
  added: boolean;
  message: string | null;
}

export interface AddPersonInput {
  person: SignerSource;
  /** The email typed for a person who has none. */
  typed: string;
  saveToContacts: boolean;
  whyNot: (person: SignerSource) => string | null;
  save: (input: { contactId: string; email: string }) => Promise<ActionResult>;
  add: (person: SignerSource) => string | void;
  /** Creates a contact for an officer who has none and links the two; left out where that is not offered. */
  link?: (input: { officerId: string; email: string; signerContactIds: string[] }) => Promise<ActionResult<{ outcome: SignerContactOutcome }>>;
  signerContactIds?: string[];
}

// Adds one person as a signer. A refusal is found before anything is written to Contacts. Returns whether they were added and
// what to say: why not, or, once added, what was not saved. A failed Contacts save still adds the person on this envelope.
export async function addPerson({ person, typed, saveToContacts, whyNot, save, add, link, signerContactIds = [] }: AddPersonInput): Promise<AddPersonResult> {
  const hasEmail = person.email.trim() !== "";
  const email = hasEmail ? person.email.trim() : typed.trim();
  const withEmail = { ...person, email };
  const refused = whyNot(withEmail);
  if (refused) return { added: false, message: refused };
  let signer = withEmail;
  let note: string | null = null;
  if (!hasEmail && email !== "" && saveToContacts && person.contactId === null && person.officerId !== null && link) {
    const saved = signerContactResult(await link({ officerId: person.officerId, email, signerContactIds }).catch(() => null));
    if (saved.refused) return { added: false, message: saved.refused };
    signer = { ...withEmail, contactId: saved.contactId };
    note = saved.note;
  } else if (!hasEmail && email !== "" && person.contactId !== null && saveToContacts) {
    const result = await save({ contactId: person.contactId, email }).catch(() => null);
    if (!result || !result.ok) note = notSavedNote(result?.error);
  }
  const refusal = add(signer);
  return refusal ? { added: false, message: refusal } : { added: true, message: note };
}
