import { localId } from "./local-id";
import type { MergedSigners } from "./merge-same-signers";
import type { WizardField, WizardSigner } from "./wizard-types";

// Undo of mergeSameSigners on the signers and fields as they are by now: the second is a signer again, with the fields that were theirs and are still there. A saved envelope has forgotten them, so they come back as a new one. The first keeps
// what was typed since, and only what the two had together goes back. Null when the first is no signer any more.
export function partSameSigners(signers: readonly WizardSigner[], fields: readonly WizardField[], merged: MergedSigners): { signers: WizardSigner[]; fields: WizardField[] } | null {
  // Saving gives a new signer another id, so the first is also found by the contact.
  const one = merged.signers.find(({ id }) => id === merged.before.id)!;
  const now = signers.find(({ id }) => id === one.id) ?? signers.find((signer) => signer.contactId === one.contactId);
  if (!now) return null;
  const id = localId();
  const { before, left } = merged;
  const back = { ...now, contactId: before.contactId, officerId: before.officerId, role: now.role === one.role ? before.role : now.role, email: now.email === one.email ? before.email : now.email, address: now.address === one.address ? before.address : now.address };
  const rest = signers.map((signer) => (signer.id === now.id ? back : signer));
  return {
    signers: [...rest.slice(0, merged.at), { ...left, id }, ...rest.slice(merged.at)],
    fields: fields.map((field) => (merged.fieldKeys.includes(field.key) && field.signerId === now.id ? { ...field, signerId: id } : field)),
  };
}
