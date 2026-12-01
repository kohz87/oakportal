import { formatRelativeDateTime } from "@/lib/time/format";
import type { SubmissionRow } from "@/server/forms/list-submissions";

export type SubmissionTableRow = Omit<SubmissionRow, "submittedAt"> & { submittedText: string; /** The time as a number, so Submitted sorts by time and not by the words shown. */ submittedAtMs: number };

// Adds the date text to each response. Call this on the server, so the browser never formats a date (Singapore time, no mismatch).
export function withSubmissionTimes(rows: SubmissionRow[]): SubmissionTableRow[] {
  return rows.map(({ submittedAt, ...row }) => ({ ...row, submittedText: formatRelativeDateTime(submittedAt), submittedAtMs: submittedAt.getTime() }));
}
