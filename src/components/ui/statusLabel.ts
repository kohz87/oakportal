// Readable labels for lower-case status keys, mirrored from the mockup's `st` helper.
const LABELS = new Map<string, string>([
  ["billed", "Billed"],
  ["upcoming", "Upcoming"],
  ["open", "Open"],
  ["due", "Due"],
  ["overdue", "Overdue"],
  ["waived", "Waived"],
]);

export function statusLabel(status: string): string {
  return LABELS.get(status) ?? status;
}
