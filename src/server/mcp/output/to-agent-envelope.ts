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
    // mail, maybeSent and notEmailed keep a mail that failed, only may have gone out or never left from reading as a
    // confirmed send. A reminder that was not emailed (email is not set up here) is not called "sent" at all.
    events: envelope.events.map((event) => ({
      action: event.action === "LINK_RESENT" && event.handedOver
        ? "LINK_GIVEN_TO_STAFF"
        : !event.notEmailed
          ? event.action
          : event.action.startsWith("EMAIL_") ? "EMAIL_NOT_SENT" : event.action.replace(/_SENT$/, "_NOT_EMAILED"),
      createdAt: event.createdAt,
      recipientId: event.recipientId,
      mail: event.mail,
      maybeSent: event.maybeSent,
      ...(event.notEmailed ? { notEmailed: true } : {}),
      ...(event.noLinks ? { noLinks: true } : {}),
      // No sender to mail: nobody was tried, so this is not a mail that failed.
      ...(event.noSender ? { noSender: true } : {}),
      ...(event.senderUnknown ? { senderUnknown: true } : {}),
    })),
  };
}
