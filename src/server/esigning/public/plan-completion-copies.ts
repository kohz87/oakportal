import { documentIdsForCopy } from "./document-ids-for-copy";

export interface CopyPlanInput {
  notifySignersOnCompletion: boolean;
  copyCcOnCompletion: boolean;
  completionCopyEmails: readonly string[];
  recipients: readonly { id: string; name: string; email: string | null; type: string; removedAt: Date | null }[];
  documents: readonly { id: string; visibility: string }[];
  assignments: readonly { recipientId: string; documentId: string }[];
}

export interface CompletionCopy {
  email: string;
  name: string | null;
  /** The first recipient with this address; null for an extra copy address that is no recipient. */
  recipientId: string | null;
  /** Every recipient whose mail this is; more than one when they share an address. Extra copy addresses add no name. */
  names: string[];
  documentIds: string[];
  /** Signers get the full certificate; CC recipients and extra copy addresses never do (it holds every signer's email and IP). */
  isSigner: boolean;
}

// Who gets a completion mail and which signed documents go with it. Removed recipients get nothing. An address that
// appears twice (a signer who is also in the extra copy list) gets one mail with the union of its documents.
export function planCompletionCopies(input: CopyPlanInput): CompletionCopy[] {
  const byEmail = new Map<string, CompletionCopy>();
  const add = (email: string, name: string | null, recipientId: string | null, documentIds: string[], isSigner: boolean) => {
    const key = email.trim().toLowerCase();
    const existing = byEmail.get(key);
    if (!existing) {
      byEmail.set(key, { email: email.trim(), name, names: name ? [name] : [], recipientId, documentIds, isSigner });
      return;
    }
    if (name) existing.names.push(name);
    existing.name ??= name;
    existing.recipientId ??= recipientId;
    existing.isSigner = existing.isSigner || isSigner;
    existing.documentIds = input.documents.map((d) => d.id).filter((id) => existing.documentIds.includes(id) || documentIds.includes(id));
  };
  for (const r of input.recipients) {
    if (!r.email || r.removedAt) continue;
    const wanted = r.type === "SIGNER" ? input.notifySignersOnCompletion : input.copyCcOnCompletion;
    if (wanted) add(r.email, r.name, r.id, documentIdsForCopy(r, input.documents, input.assignments), r.type === "SIGNER");
  }
  for (const email of input.completionCopyEmails) add(email, null, null, documentIdsForCopy(null, input.documents, input.assignments), false);
  return [...byEmail.values()];
}
