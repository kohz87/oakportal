import { humanizeEnum } from "@/lib/labels/humanize-enum";

// Readable labels for status keys: the mockup's lower-case words, the generated document statuses, the vault queue
// states (worded as the queue shows them) and signing envelope statuses.
const LABELS = new Map<string, string>([
  ["billed", "Billed"],
  ["upcoming", "Upcoming"],
  ["open", "Open"],
  ["due", "Due"],
  ["overdue", "Overdue"],
  ["waived", "Waived"],
  ["DRAFT", "Draft"],
  ["FINALIZED", "Finalized"],
  ["Finalized", "Finalized"],
  ["ARCHIVED", "Archived"],
  ["UPLOADED", "Queued"],
  ["QUEUED", "Queued"],
  ["PROCESSING", "Processing"],
  ["SPLIT_PENDING", "Processing"],
  ["SPLIT_DONE", "Processing"],
  ["EXTRACTION_DONE", "Pending review"],
  ["FILED_NOT_READ", "Filed, not read"],
  ["FAILED_RETRYABLE", "Failed"],
  ["FAILED_PERMANENT", "Failed"],
  ["DEAD_LETTER", "Failed"],
  ["SENT", "Sent"],
  ["VIEWED", "Viewed"],
  ["SIGNED", "Signed"],
  ["COMPLETED", "Completed"],
  ["DECLINED", "Declined"],
  ["EXPIRED", "Expired"],
  ["VOIDED", "Voided"],
]);

// A readable label for a status. Unknown upper-case or lower-case single-word keys ("PENDING", "completed", "in_progress") are
// written as words with a capital; other text is shown as it is.
export function statusLabel(status: string): string {
  const known = LABELS.get(status);
  if (known) return known;
  return /^[A-Z0-9_]+$/.test(status) || /^[a-z]+(_[a-z]+)*$/.test(status) ? humanizeEnum(status) : status;
}
