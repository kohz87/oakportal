import { firstNames } from "@/lib/backup/first-names";
import type { BackupManifest } from "@/lib/backup/manifest-schema";

// The warning on a finished backup row when some stored files were missing or damaged on disk, with the first few by name. Null when
// none were left out.
export function missingFilesWarning(files: BackupManifest["missingFiles"]): string | null {
  if (files.length === 0) return null;
  const one = files.length === 1;
  const reasons = ["missing", "damaged"].filter((reason) => files.some((file) => file.reason === reason)).join(" or ");
  return files.length + (one ? " stored file was " : " stored files were ") + reasons + " on disk and " + (one ? "is" : "are") + " not in this backup: " + firstNames(files.map((file) => file.name)) + ".";
}
