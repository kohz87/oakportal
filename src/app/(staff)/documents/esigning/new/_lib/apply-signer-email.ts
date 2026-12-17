import type { SignerContactOutcome } from "@/server/esigning/save-signer-contact";
import type { ActionResult } from "../../../../_shared/action-result";
import { notSavedNote } from "./not-saved-note";
import { signerContactResult } from "./signer-contact-result";
import { signerEmailProblem } from "./signer-email-problem";
import type { SignerSource } from "./signer-source-types";

export interface ApplySignerEmailInput {
  signer: { contactId: string | null; officerId: string | null };
  person: SignerSource | null;
  typed: string;
  saveToContacts: boolean;
  canLinkOfficer: boolean;
  /** The other signers, for the duplicate check and their contacts. */
  others: { name: string; email: string; contactId: string | null }[];
  saveEmail: (input: { contactId: string; email: string }) => Promise<ActionResult>;
  link: (input: { officerId: string; email: string; signerContactIds: string[] }) => Promise<ActionResult<{ outcome: SignerContactOutcome }>>;
}

export interface ApplySignerEmailResult {
  /** What to show on the signer; null when the email was refused and nothing changed. */
  patch: { email: string; contactId: string | null } | null;
  message: string | null;
  /** The email is now on the person's contact. */
  saved: boolean;
  /** Every post of the person was linked to that contact just now. */
  linked: boolean;
}

// Gives a signer an email: checks it, saves it to Contacts when ticked (and links an officer's contact when needed), and says what happened.
// A refusal is returned with patch null and nothing written. A failed Contacts save still gives the signer the email, with a note.
export async function applySignerEmail(input: ApplySignerEmailInput): Promise<ApplySignerEmailResult> {
  const { signer, person, others, saveToContacts, canLinkOfficer, saveEmail, link } = input;
  const email = input.typed.trim();
  const problem = signerEmailProblem(input.typed, "Enter a valid email address.");
  const refused = (message: string | null) => ({ patch: null, message, saved: false, linked: false });
  if (problem) return refused(problem);
  const taken = others.find((other) => other.email.trim().toLowerCase() === email.toLowerCase());
  if (taken) return refused(taken.name + " already uses this email.");
  // What the signer gets when nothing reached Contacts.
  const unsaved = (contactId: string | null, message: string | null) => ({ patch: { email, contactId }, message, saved: false, linked: false });
  if (!saveToContacts) return unsaved(signer.contactId, null);
  const signerContactIds = others.flatMap((other) => (other.contactId === null ? [] : [other.contactId]));
  if (signer.contactId !== null) {
    const saved = await saveEmail({ contactId: signer.contactId, email }).catch(() => null);
    if (!saved || !saved.ok) return unsaved(signer.contactId, notSavedNote(saved?.error));
    if (person?.hasUnlinkedPost && canLinkOfficer && signer.officerId !== null) {
      const linked = await link({ officerId: signer.officerId, email, signerContactIds }).catch(() => null);
      if (!linked || !linked.ok) {
        return { patch: { email, contactId: signer.contactId }, message: "Saved, but not every post could be linked to the contact.", saved: true, linked: false };
      }
      return { patch: { email, contactId: signer.contactId }, message: null, saved: true, linked: true };
    }
    return { patch: { email, contactId: signer.contactId }, message: null, saved: true, linked: false };
  }
  if (signer.officerId !== null && canLinkOfficer && !person?.isCompany && !person?.contactUnavailable && person) {
    const result = signerContactResult(await link({ officerId: signer.officerId, email, signerContactIds }).catch(() => null));
    if (result.refused) return refused(result.refused);
    const stored = result.contactId !== null;
    return { patch: { email, contactId: result.contactId }, message: result.note, saved: stored, linked: stored };
  }
  return unsaved(null, null);
}
