import type { MailKind } from "@/server/esigning/event-mail-outcome";
import { SENT_CHANGE_LABELS } from "@/server/esigning/sent-changes";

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
// Added to a completion email that had no links.
const NO_LINKS_NOTE = " (no download links: no public address is set up)";
// Events whose mail may have gone out although it reported a failure.
const MAYBE_LABELS: Record<string, string> = {
  EMAIL_SENT: "Invitation email may have been sent",
  REMINDER_SENT: "Reminder may have been sent",
  MANUAL_REMINDER_SENT: "Reminder by staff may have been sent",
  LINK_RESENT: "Signing link may have been sent again",
  EXPIRY_REMINDER_SENT: "Reminder before expiry may have been sent",
};

// The decline notice, and older summary rows for completion mails without links, are worded by the mail, never as an
// invitation. "not sent" covers older rows that do not say whether the send failed or email was not set up.
const NOTICE_LABELS = {
  decline: {
    sent: "Decline notice sent to the sender",
    maybe: "Decline notice may have been sent",
    failed: "Decline notice to the sender was not sent",
  },
  "completion-no-links": {
    sent: "Completion email sent without download links: no public address is set up",
    maybe: "Completion email may have been sent, without download links: no public address is set up",
    failed: "Completion email not sent, and no download links could be made: no public address is set up",
  },
};
// Mail that only reached the local outbox, because email is not set up here: nothing went to anyone.
const NOT_EMAILED_LABELS = {
  invite: "No invitation email: email is not set up here",
  reminder: "Reminder not emailed: email is not set up here",
  resend: "Signing link not emailed: email is not set up here",
  completion: "No completion email: email is not set up here",
  decline: "Decline notice not emailed: email is not set up here",
};

// A CORRECTED event with a change listed in SENT_CHANGE_LABELS (an unlock, an email fix, a new expiry or new reminder
// settings) was made after sending and reads as that; it is not a draft edit.
export function eventLabel(action: string, change?: string | null, mail?: MailKind | null, maybeSent = false, notEmailed = false, invitation = false, noLinks = false, more: { noSender?: boolean; senderUnknown?: boolean; handedOver?: boolean; portal?: boolean; savedSignature?: boolean; savedInitials?: boolean } = {}): string {
  // A signer who came in through the staff hand-off.
  if (more.portal && action === "VIEWED") return "Opened while signed in to Oakportal";
  if (more.portal && action === "CONSENTED") return "Consent given (signed in to Oakportal)";
  if (more.portal && action === "SIGNED") {
    const how = more.savedSignature ? "Signed with saved signature" : more.savedInitials ? "Signed with saved initials" : "Signature given";
    return how + " (signed in to Oakportal)";
  }
  // An older resend row that only gave staff the link: nothing was sent.
  if (action === "LINK_RESENT" && more.handedOver) return "Link given to staff";
  if (mail === "decline" && more.noSender) return "Decline notice not sent: the person who sent it is no longer active";
  if (mail === "completion" && more.noSender) return "No completion email to the sender: that person is no longer active or has no email address";
  if (mail === "completion" && more.senderUnknown) return "Completion email to the sender was not sent: the sender could not be looked up";
  if (mail === "decline" && notEmailed) return NOT_EMAILED_LABELS.decline;
  if ((action === "EMAIL_SENT" || action === "EMAIL_FAILED") && (mail === "decline" || mail === "completion-no-links")) {
    return NOTICE_LABELS[mail][action === "EMAIL_FAILED" ? "failed" : maybeSent ? "maybe" : "sent"];
  }
  // Before the lookup below, where "Email sent" that may have gone out reads as the invitation.
  if (mail === "completion") {
    const what = notEmailed
      ? NOT_EMAILED_LABELS.completion
      : action === "EMAIL_FAILED"
        ? FAILED_LABELS.completion
        : maybeSent ? "Completion email may have been sent" : "Completion email sent";
    return noLinks ? what + NO_LINKS_NOTE : what;
  }
  // A reminder or resend that was in fact the invitation is named as the invitation.
  if (invitation) {
    if (notEmailed) return NOT_EMAILED_LABELS.invite;
    if (maybeSent) return MAYBE_LABELS.EMAIL_SENT!;
    if (action === "EMAIL_FAILED") return FAILED_LABELS.invite;
    if (action === "MANUAL_REMINDER_SENT" || action === "LINK_RESENT") return "Invitation sent by staff";
    if (action === "REMINDER_SENT" || action === "EXPIRY_REMINDER_SENT") return "Invitation sent";
  }
  if (notEmailed && action === "EMAIL_FAILED") return NOT_EMAILED_LABELS[mail === "reminder" || mail === "resend" ? mail : "invite"];
  if (notEmailed && (action === "REMINDER_SENT" || action === "EXPIRY_REMINDER_SENT")) return NOT_EMAILED_LABELS.reminder;
  if (notEmailed && action === "LINK_RESENT") return NOT_EMAILED_LABELS.resend;
  if (action === "EMAIL_FAILED" && mail && mail !== "decline" && mail !== "completion-no-links") return FAILED_LABELS[mail];
  if (maybeSent && MAYBE_LABELS[action]) return MAYBE_LABELS[action];
  if (action === "EMAIL_SENT" && mail === "invite") return "Invitation email sent";
  const sentChange = action === "CORRECTED" && change ? SENT_CHANGE_LABELS[change] : undefined;
  if (sentChange) return sentChange;
  return EVENT_LABELS[action] ?? action;
}
