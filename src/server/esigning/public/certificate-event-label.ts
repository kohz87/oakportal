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
  EXPIRED: "Expired",
  PDF_GENERATION_FAILED: "Signed copy could not be made",
  ACCESS_CODE_SENT: "One-time code sent",
  ACCESS_CODE_LOCKED: "One-time code locked after too many tries",
};

export function certificateEventLabel(action: string, change?: string | null): string {
  if (action === "CORRECTED" && change === "unlocked") return "Signer unlocked";
  return LABELS[action] ?? action;
}
