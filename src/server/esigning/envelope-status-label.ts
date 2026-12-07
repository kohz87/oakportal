// Wording of each envelope status, as the mockup shows it. The label is also the key of the status pill tone.
const LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  VOIDED: "Voided",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

export function envelopeStatusLabel(status: string): string {
  return Object.hasOwn(LABELS, status) ? LABELS[status]! : status;
}
