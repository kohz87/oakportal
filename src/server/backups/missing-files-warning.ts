// The warning on a finished backup row when some stored files were not on disk. Null when none were missing.
export function missingFilesWarning(count: number): string | null {
  if (count === 0) return null;
  return count + (count === 1 ? " stored file was" : " stored files were") + " missing on disk and " + (count === 1 ? "is" : "are") + " not in this backup.";
}
