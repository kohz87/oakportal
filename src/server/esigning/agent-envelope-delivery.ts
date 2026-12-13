// The delivery settings an agent envelope starts with. Email, not a manual link: an approved send emails the signers, because the
// approver has no link to copy. Every other setting is the wizard default: signing link only, no expiry, no reminders, and
// every completion option on. The subject and message are left out, so the envelope keeps the text it already has.
export function agentEnvelopeDelivery() {
  return {
    deliveryMethod: "EMAIL" as const,
    expiryDays: null,
    expiresAt: null,
    remindersEnabled: false,
    reminderEveryDays: null,
    reminderMaxCount: null,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
  };
}
