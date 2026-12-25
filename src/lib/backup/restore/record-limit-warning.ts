import { formatBytes } from "../format-bytes";
import { restoreMaxBytes } from "./restore-max-bytes";

// The warning on a finished backup whose records are more than a restore here opens (readArchiveContents refuses it). Null when it
// fits. Worked out when the list is shown, so it follows the limit as it is now.
export function recordLimitWarning(dataBytes: number, maxBytes: number = restoreMaxBytes()): string | null {
  if (dataBytes <= maxBytes) return null;
  return (
    "The records in this backup are larger than the restore limit of " + formatBytes(maxBytes) + ", so it cannot be restored yet. " +
    "Ask whoever runs this installation to raise RESTORE_MAX_BYTES."
  );
}
