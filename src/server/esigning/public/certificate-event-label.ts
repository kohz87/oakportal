import { SENT_CHANGE_LABELS } from "../sent-changes";

// Plain-English label for each audit event on the certificate.
const LABELS: Record<string, string> = {
  CREATED: "Envelope created",
  SENT: "Sent for signature",
  VIEWED: "Viewed the document",
  CONSENTED: "Agreed to electronic signing",
  SIGNED: "Signed",
  DECLINED: "Declined to sign",
  VOIDED: "Voided",
  CORRECTED: "Corrected",
  COMPLETED: "Completed",
  REMINDER_SENT: "Reminder sent",
  MANUAL_REMINDER_SENT: "Reminder sent",
  LINK_RESENT: "Signing link sent again",
  EXPIRY_REMINDER_SENT: "Reminder sent",
  EMAIL_SENT: "Email sent",
  EMAIL_FAILED: "Email could not be sent",
  EXPIRED: "Expired",
  PDF_GENERATION_FAILED: "Signed copy could not be made",
  ACCESS_CODE_SENT: "One-time code sent",
  ACCESS_CODE_LOCKED: "One-time code locked after too many tries",
};

// A draft edit (before the first send) reads "Draft edited"; "Corrected" is kept for a change after the envelope was sent.
export function certificateEventLabel(action: string, change?: string | null, draft = false, invitation = false, access: { portal?: true; savedSignature?: true; savedInitials?: true } = {}): string {
  if (action === "VIEWED" && access.portal) return "Opened from Oakportal";
  if (action === "SIGNED" && access.savedSignature) return "Signed with saved signature";
  if (action === "SIGNED" && access.savedInitials) return "Signed with saved initials";
  // A reminder or resend that was in fact the invitation.
  if (invitation && ["REMINDER_SENT", "MANUAL_REMINDER_SENT", "EXPIRY_REMINDER_SENT", "LINK_RESENT"].includes(action)) return "Invitation sent";
  if (action === "CORRECTED" && draft) return "Draft edited";
  const sentChange = action === "CORRECTED" && change ? SENT_CHANGE_LABELS[change] : undefined;
  if (sentChange) return sentChange;
  return LABELS[action] ?? action;
}
