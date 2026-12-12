import type { MailKind } from "@/server/esigning/event-mail-outcome";

// Wording for the audit trail, as the mockup shows it.
const EVENT_LABELS: Record<string, string> = {
  CREATED: "Envelope started",
  SENT: "Link sent",
  VIEWED: "Viewed",
  CONSENTED: "Consent given",
  SIGNED: "Signed",
  DECLINED: "Declined",
  VOIDED: "Voided",
  CORRECTED: "Draft changed",
  COMPLETED: "Completed",
  REMINDER_SENT: "Reminder sent",
  MANUAL_REMINDER_SENT: "Reminder sent by staff",
  LINK_RESENT: "Signing link sent again",
  EXPIRY_REMINDER_SENT: "Reminder before expiry sent",
  EMAIL_SENT: "Email sent",
  EMAIL_FAILED: "Email could not be sent",
  EXPIRED: "Expired",
  PDF_GENERATION_FAILED: "Signed PDF failed",
  ACCESS_CODE_SENT: "Access code sent",
  ACCESS_CODE_LOCKED: "Access code locked",
};

// Mail that did not go out, by the kind of mail.
const FAILED_LABELS = {
  invite: "Invitation email could not be sent",
  reminder: "Reminder email could not be sent",
  resend: "Signing link email could not be sent",
  completion: "Completion email could not be sent",
};
// Events whose mail may have gone out although it reported a failure.
const MAYBE_LABELS: Record<string, string> = {
  EMAIL_SENT: "Invitation email may have been sent",
  REMINDER_SENT: "Reminder may have been sent",
  MANUAL_REMINDER_SENT: "Reminder by staff may have been sent",
  LINK_RESENT: "Signing link may have been sent again",
  EXPIRY_REMINDER_SENT: "Reminder before expiry may have been sent",
};

// A CORRECTED event with change "unlocked" is a staff unlock and one with change "email" is a signer's email fixed after
// sending; neither is a draft edit.
export function eventLabel(action: string, change?: string | null, mail?: MailKind | null, maybeSent = false, outbox = false): string {
  if (action === "EMAIL_FAILED" && mail) return FAILED_LABELS[mail];
  // Before the lookup below, where "Email sent" that may have gone out reads as the invitation.
  if (action === "EMAIL_SENT" && mail === "completion") {
    if (outbox) return "Completion email kept in the local outbox";
    return maybeSent ? "Completion email may have been sent" : "Completion email sent";
  }
  if (maybeSent && MAYBE_LABELS[action]) return MAYBE_LABELS[action];
  if (action === "CORRECTED" && change === "unlocked") return "Signer unlocked";
  if (action === "CORRECTED" && change === "email") return "Signer email corrected";
  return EVENT_LABELS[action] ?? action;
}
