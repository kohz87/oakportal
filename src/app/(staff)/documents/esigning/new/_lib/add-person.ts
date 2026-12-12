import type { ActionResult } from "../../../../_shared/action-result";
import type { SignerSource } from "./signer-source-types";

export interface AddPersonInput {
  person: SignerSource;
  /** The email typed for a person who has none. */
  typed: string;
  saveToContacts: boolean;
  whyNot: (person: SignerSource) => string | null;
  save: (input: { contactId: string; email: string }) => Promise<ActionResult>;
  add: (person: SignerSource) => string | void;
}

// Adds one person as a signer. A refusal is found before anything is written to Contacts. Returns what to say, or null.
// A failed Contacts save is said, and the person is still added on this envelope.
export async function addPerson({ person, typed, saveToContacts, whyNot, save, add }: AddPersonInput): Promise<string | null> {
  const hasEmail = person.email.trim() !== "";
  const email = hasEmail ? person.email.trim() : typed.trim();
  const withEmail = { ...person, email };
  const refused = whyNot(withEmail);
  if (refused) return refused;
  let problem: string | null = null;
  if (!hasEmail && email !== "" && person.contactId !== null && saveToContacts) {
    const result = await save({ contactId: person.contactId, email }).catch(() => null);
    if (!result || !result.ok) problem = result?.error ?? "The email could not be saved to Contacts.";
  }
  return add(withEmail) || problem;
}
