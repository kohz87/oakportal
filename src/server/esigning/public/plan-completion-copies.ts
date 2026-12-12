import { documentIdsForCopy } from "./document-ids-for-copy";

export interface CopyPlanInput {
  notifySignersOnCompletion: boolean;
  copyCcOnCompletion: boolean;
  completionCopyEmails: readonly string[];
  recipients: readonly { id: string; name: string; email: string | null; type: string; removedAt: Date | null }[];
  documents: readonly { id: string; visibility: string }[];
  assignments: readonly { recipientId: string; documentId: string }[];
  /** The person who sent the envelope, who always gets every document. Null when their account is gone or has no address. */
  sender: { name: string; email: string } | null;
}

export interface CompletionCopy {
  email: string;
  name: string | null;
  /** The first recipient with this address; null for an address that is no recipient (an extra copy address or the sender). */
  recipientId: string | null;
  /** Every recipient whose mail this is; more than one when they share an address. Extra copy addresses and the sender add no name. */
  names: string[];
  documentIds: string[];
  /** This mail is (also) the sender's. */
  isSender: boolean;
}

// Who gets a completion mail and which signed documents go with it; the certificate goes with every one. Removed recipients
// get nothing. An address that appears twice (a signer who is also the sender, say), compared without case, gets one mail with
// the union of its documents.
export function planCompletionCopies(input: CopyPlanInput): CompletionCopy[] {
  const byEmail = new Map<string, CompletionCopy>();
  const inOrder = (ids: readonly string[]) => input.documents.map((d) => d.id).filter((id) => ids.includes(id));
  const add = (email: string, name: string | null, recipientId: string | null, documentIds: string[], isSender: boolean) => {
    const key = email.trim().toLowerCase();
    if (!key) return;
    const existing = byEmail.get(key);
    if (!existing) {
      byEmail.set(key, { email: email.trim(), name, names: name && !isSender ? [name] : [], recipientId, documentIds, isSender });
      return;
    }
    if (name && !isSender) existing.names.push(name);
    existing.name ??= name;
    existing.recipientId ??= recipientId;
    existing.isSender = existing.isSender || isSender;
    existing.documentIds = inOrder([...existing.documentIds, ...documentIds]);
  };
  for (const r of input.recipients) {
    if (!r.email || r.removedAt) continue;
    const wanted = r.type === "SIGNER" ? input.notifySignersOnCompletion : input.copyCcOnCompletion;
    if (wanted) add(r.email, r.name, r.id, documentIdsForCopy(r, input.documents, input.assignments), false);
  }
  for (const email of input.completionCopyEmails) add(email, null, null, documentIdsForCopy(null, input.documents, input.assignments), false);
  // Last, so a sender who is also a recipient keeps that recipient's name and trail entry.
  if (input.sender) add(input.sender.email, input.sender.name || null, null, input.documents.map((d) => d.id), true);
  return [...byEmail.values()];
}
