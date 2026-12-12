import type { EnvelopeView } from "@/server/esigning/get-envelope";

// What an agent may see of an envelope: status, signers and their progress, document names and the history. Signer
// emails and addresses, field positions, file hashes and every link stay out.
export function toAgentEnvelope(envelope: EnvelopeView) {
  return {
    id: envelope.id,
    title: envelope.title,
    status: envelope.status,
    companyId: envelope.companyId,
    companyName: envelope.companyName,
    signingOrder: envelope.signingOrder,
    // A draft holds the number of days; the date is set when it is sent.
    expiryDays: envelope.expiryDays,
    expiresAt: envelope.expiresAt,
    createdAt: envelope.createdAt,
    sentAt: envelope.sentAt,
    completedAt: envelope.completedAt,
    voidedAt: envelope.voidedAt,
    voidReason: envelope.voidReason,
    documents: envelope.documents.map((doc) => ({ id: doc.id, fileName: doc.fileName, pageCount: doc.pageCount })),
    recipients: envelope.recipients.map((recipient) => ({
      id: recipient.id,
      name: recipient.name,
      role: recipient.role,
      type: recipient.type,
      signingOrder: recipient.signingOrder,
      status: recipient.status,
      viewedAt: recipient.viewedAt,
      signedAt: recipient.signedAt,
      declinedAt: recipient.declinedAt,
      declineReason: recipient.declineReason,
    })),
    // mail, maybeSent and outbox keep a mail that failed, only may have gone out or stayed in the local outbox from reading as a confirmed send.
    events: envelope.events.map((event) => ({ action: event.action, createdAt: event.createdAt, recipientId: event.recipientId, mail: event.mail, maybeSent: event.maybeSent, ...(event.outbox ? { outbox: true } : {}) })),
  };
}
