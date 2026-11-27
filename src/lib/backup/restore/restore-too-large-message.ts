import { formatBytes } from "../format-bytes";

// The refusal shown when a backup is bigger than the restore limit.
export function restoreTooLargeMessage(maxBytes: number): string {
  return (
    "This backup is larger than the restore limit of " + formatBytes(maxBytes) + " (uncompressed), so it is not opened. " +
    "Ask whoever runs this installation to raise RESTORE_MAX_BYTES, or restore a smaller backup."
  );
}
