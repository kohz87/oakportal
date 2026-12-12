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
};
// Events whose mail may have gone out although it reported a failure.
const MAYBE_LABELS: Record<string, string> = {
  EMAIL_SENT: "Invitation email may have been sent",
  REMINDER_SENT: "Reminder may have been sent",
  MANUAL_REMINDER_SENT: "Reminder by staff may have been sent",
  LINK_RESENT: "Signing link may have been sent again",
  EXPIRY_REMINDER_SENT: "Reminder before expiry may have been sent",
};

// Mail that only reached the local outbox, because email is not set up here: nothing went to anyone.
const NOT_EMAILED_LABELS = {
  invite: "No invitation email: email is not set up here",
  reminder: "Reminder not emailed: email is not set up here",
  resend: "Signing link not emailed: email is not set up here",
};

// A CORRECTED event with change "unlocked" is a staff unlock and one with change "email" is a signer's email fixed after
// sending; neither is a draft edit.
export function eventLabel(action: string, change?: string | null, mail?: "invite" | "reminder" | "resend" | null, maybeSent = false, notEmailed = false, invitation = false): string {
  // A reminder or resend that was in fact the invitation is named as the invitation.
  if (invitation) {
    if (notEmailed) return NOT_EMAILED_LABELS.invite;
    if (maybeSent) return MAYBE_LABELS.EMAIL_SENT!;
    if (action === "EMAIL_FAILED") return FAILED_LABELS.invite;
    if (action === "MANUAL_REMINDER_SENT" || action === "LINK_RESENT") return "Invitation sent by staff";
    if (action === "REMINDER_SENT" || action === "EXPIRY_REMINDER_SENT") return "Invitation sent";
  }
  if (notEmailed && action === "EMAIL_FAILED") return NOT_EMAILED_LABELS[mail ?? "invite"];
  if (notEmailed && (action === "REMINDER_SENT" || action === "EXPIRY_REMINDER_SENT")) return NOT_EMAILED_LABELS.reminder;
  if (notEmailed && action === "LINK_RESENT") return NOT_EMAILED_LABELS.resend;
  if (action === "EMAIL_FAILED" && mail) return FAILED_LABELS[mail];
  if (maybeSent && MAYBE_LABELS[action]) return MAYBE_LABELS[action];
  if (action === "CORRECTED" && change === "unlocked") return "Signer unlocked";
  if (action === "CORRECTED" && change === "email") return "Signer email corrected";
  return EVENT_LABELS[action] ?? action;
}
