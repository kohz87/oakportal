import { formatBytes } from "../format-bytes";

// The refusal shown when a backup holds more record data than the restore limit.
export function restoreTooLargeMessage(maxBytes: number): string {
  return (
    "The records in this backup are larger than the restore limit of " + formatBytes(maxBytes) + ", so it is not opened. " +
    "Ask whoever runs this installation to raise RESTORE_MAX_BYTES, or restore a smaller backup."
  );
}
