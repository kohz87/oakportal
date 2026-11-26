// A queue status that some Oakportal job would pick up again (send the mail, upload the file, retry). Rows in these states
// are copied as history only (R19): they must not make Oakportal send or upload anything.
export function isUnfinishedStatus(status: unknown): boolean {
  return status === "PENDING" || status === "PROCESSING" || status === "FAILED_RETRYABLE";
}
