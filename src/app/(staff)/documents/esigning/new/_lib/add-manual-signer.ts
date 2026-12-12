import type { SignerContactOutcome } from "@/server/esigning/save-signer-contact";
import type { ActionResult } from "../../../../_shared/action-result";
import { signerContactResult } from "./signer-contact-result";

export interface AddManualSignerInput {
  name: string;
  role: string;
  email: string;
  save: boolean;
  signerContactIds: string[];
  whyNot: (person: { contactId: string | null; name: string; email: string }) => string | null;
  saveContact: (input: { name: string; email: string; signerContactIds: string[] }) => Promise<ActionResult<{ outcome: SignerContactOutcome }>>;
  add: (person: { name: string; role: string; email: string; contactId: string | null }) => string | void;
}

// Adds "Someone else" as a signer: the refusal first, then the Contacts save, then the add. A refusal writes nothing. A failed save is said, and the person is still added.
export async function addManualSigner(input: AddManualSignerInput): Promise<{ added: boolean; message: string | null }> {
  const { name, role, email, save, signerContactIds, whyNot, saveContact, add } = input;
  const refused = whyNot({ name, email, contactId: null });
  if (refused) return { added: false, message: refused };
  let contactId: string | null = null;
  let note: string | null = null;
  if (save && email !== "") {
    const result = signerContactResult(await saveContact({ name, email, signerContactIds }).catch(() => null));
    if (result.refused) return { added: false, message: result.refused };
    contactId = result.contactId;
    note = result.note;
  }
  const refusal = add({ name, role, email, contactId });
  if (refusal) return { added: false, message: refusal };
  return { added: true, message: note };
}
