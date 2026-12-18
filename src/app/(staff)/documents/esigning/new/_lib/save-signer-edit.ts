import type { SignerContactOutcome } from "@/server/esigning/save-signer-contact";
import type { ActionResult } from "../../../../_shared/action-result";
import { signerContactResult } from "./signer-contact-result";
import type { SignerEditContext } from "./signer-edit-context";

export type SignerEditMode = "update" | "create" | "none";

export interface SaveSignerEditInput {
  signer: { name: string; email: string; contactId: string | null; officerId: string | null };
  /** The name and email as typed in the form, trimmed and validated. */
  name: string;
  email: string;
  mode: SignerEditMode;
  /** The "Update the contact" or "Save to Contacts" toggle. */
  toggle: boolean;
  context: Pick<SignerEditContext, "companyId" | "person" | "canLinkOfficer" | "signerContactIds">;
  update: (input: { contactId: string; name?: string; email?: string; companyId: string | null }) => Promise<ActionResult>;
  save: (input: {
    officerId?: string;
    name?: string;
    email: string;
    signerContactIds: string[];
  }) => Promise<ActionResult<{ outcome: SignerContactOutcome }>>;
}

export interface SaveSignerEditResult {
  /** What the row takes; null keeps the form open with the message. */
  patch: { name: string; email: string; contactId: string | null } | null;
  /** The form error when patch is null, else a note for the row. */
  message: string | null;
  /** Contacts changed. */
  saved: boolean;
}

const CONTACT_FAILED = "The contact could not be updated. Check your connection and try again.";
const CREATE_FAILED = "This signer could not be saved to Contacts.";
const NOT_ALL_LINKED = "Saved, but not every post could be linked to the contact.";
const NOT_LINKED = "Not every post could be linked to the contact.";

// Saves an edited signer to Contacts when the toggle is on: updates the linked contact ("update"), or creates or finds one ("create").
// Nothing is sent when the toggle is off, or when nothing changed and there is no email to make a contact with; an unchanged update
// still links the person's other posts. A refusal keeps the form open; a note goes with a saved row.
export async function saveSignerEdit(input: SaveSignerEditInput): Promise<SaveSignerEditResult> {
  const { signer, name, email, mode, toggle, context } = input;
  const kept: SaveSignerEditResult = { patch: { name, email, contactId: signer.contactId }, message: null, saved: false };
  if (mode === "none" || !toggle) return kept;

  if (mode === "update") {
    if (signer.contactId === null) return kept;
    const sendName = name !== signer.name ? name : undefined;
    const sendEmail = email !== "" && email.toLowerCase() !== signer.email.toLowerCase() ? email : undefined;
    const changed = sendName !== undefined || sendEmail !== undefined;
    if (changed) {
      let result: ActionResult | null;
      try {
        result = await input.update({ contactId: signer.contactId, name: sendName, email: sendEmail, companyId: context.companyId });
      } catch {
        result = null;
      }
      if (result === null) return { patch: null, message: CONTACT_FAILED, saved: false };
      if (!result.ok) return { patch: null, message: result.error || CONTACT_FAILED, saved: false };
    }
    // The person's other posts are linked even when nothing was typed.
    const patch = { name, email, contactId: signer.contactId };
    const person = context.person;
    if (!person?.hasUnlinkedPost || !context.canLinkOfficer || signer.officerId === null || email === "") {
      return { patch, message: null, saved: changed };
    }
    let linked: ActionResult<{ outcome: SignerContactOutcome }> | null;
    try {
      linked = await input.save({ officerId: signer.officerId, email, signerContactIds: context.signerContactIds });
    } catch {
      linked = null;
    }
    if (linked === null || !linked.ok) return { patch, message: changed ? NOT_ALL_LINKED : NOT_LINKED, saved: changed };
    return { patch, message: null, saved: true };
  }

  // mode "create": an officer's person is found by the officer record; someone else is saved by name and email.
  if (email === "" && signer.email === "" && name === signer.name) return kept;
  const officerId = signer.officerId ?? undefined;
  const sendName = officerId === undefined || name !== signer.name ? name : undefined;
  let result: ActionResult<{ outcome: SignerContactOutcome }> | null;
  try {
    result = await input.save({ officerId, name: sendName, email, signerContactIds: context.signerContactIds });
  } catch {
    result = null;
  }
  // The form is still open and nothing was applied, so the message must not say the signer was added.
  if (result === null) return { patch: null, message: CREATE_FAILED + " Check your connection and try again.", saved: false };
  if (!result.ok) return { patch: null, message: CREATE_FAILED + " " + result.error, saved: false };
  const shaped = signerContactResult(result);
  if (shaped.refused !== null) return { patch: null, message: shaped.refused, saved: false };
  return { patch: { name, email, contactId: shaped.contactId }, message: shaped.note, saved: shaped.contactId !== null };
}
