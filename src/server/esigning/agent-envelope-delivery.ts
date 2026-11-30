import { DAY_MS } from "@/lib/time/ms-constants";

const EXPIRY_DAYS = 14;

// The delivery settings an agent envelope starts with. Email, not a share link: an approved send emails the signers, because the
// approver has no link to copy. Every other setting is the wizard default: a one-time code, expiry in 14 days, no reminders, and
// every completion option on. The subject and message are left out, so the envelope keeps the text it already has.
export function agentEnvelopeDelivery(now: Date) {
  return {
    deliveryMethod: "EMAIL" as const,
    expiresAt: new Date(now.getTime() + EXPIRY_DAYS * DAY_MS),
    remindersEnabled: false,
    reminderEveryDays: null,
    reminderMaxCount: null,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    attachCertificate: true,
    saveToSharePoint: false,
  };
}
