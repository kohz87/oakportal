import type { UploadRefusalReason } from "./upload-refused-error";

// The sentence a person sees for each refusal. Safe to show: no file content, names or sizes beyond the limit text.
export function uploadRefusalMessage(reason: UploadRefusalReason): string {
  if (reason === "magic") return "This is not an Oakcloud backup file (.oakbackup).";
  if (reason === "oakportal-backup") {
    return "This is an Oakportal backup. This page only imports Oakcloud backups. To restore, use Restore in the list on Backup and restore.";
  }
  if (reason === "too-large") return "The file is larger than the import limit set on this install.";
  if (reason === "empty") return "The file is empty.";
  return "The upload did not finish. Try again.";
}
