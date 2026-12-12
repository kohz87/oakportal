const EXPIRY_DAYS = 14;

// The delivery settings an agent envelope starts with. Email, not a share link: an approved send emails the signers, because the
// approver has no link to copy. Every other setting is the wizard default: a one-time code, expiry 14 days after sending, no reminders, and
// every completion option on. The subject and message are left out, so the envelope keeps the text it already has.
export function agentEnvelopeDelivery() {
  return {
    deliveryMethod: "EMAIL" as const,
    expiryDays: EXPIRY_DAYS,
    expiresAt: null,
    remindersEnabled: false,
    reminderEveryDays: null,
    reminderMaxCount: null,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    // Not used by the server; kept while the wizard still carries the field.
    attachCertificate: true,
  };
}
