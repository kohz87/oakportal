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
  EXPIRED: "Expired",
  PDF_GENERATION_FAILED: "Signed PDF failed",
  ACCESS_CODE_SENT: "Access code sent",
  ACCESS_CODE_LOCKED: "Access code locked",
};

export function eventLabel(action: string): string {
  return EVENT_LABELS[action] ?? action;
}
