import { planCompletionCopies, type CompletionCopy } from "@/server/esigning/public/plan-completion-copies";
import type { EnvelopeView } from "./envelope-types";

export type PlannedCopiesInput = Pick<EnvelopeView, "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "sender">;

// The completion mails this envelope is set to send, worked out from the page's view of it (which has no removed recipients).
export function plannedCompletionCopies(envelope: PlannedCopiesInput): CompletionCopy[] {
  return planCompletionCopies({
    notifySignersOnCompletion: envelope.notifySignersOnCompletion,
    copyCcOnCompletion: envelope.copyCcOnCompletion,
    completionCopyEmails: envelope.completionCopyEmails,
    recipients: envelope.recipients.map((recipient) => ({ ...recipient, removedAt: null })),
    documents: envelope.documents,
    assignments: envelope.recipients.flatMap((recipient) => recipient.documentIds.map((documentId) => ({ recipientId: recipient.id, documentId }))),
    sender: envelope.sender,
  });
}
