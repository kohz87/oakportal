// The warning on a finished backup row when some Word template files were not on disk or had changed. Null when none were left out.
export function missingTemplateFilesWarning(count: number): string | null {
  if (count === 0) return null;
  return count + (count === 1 ? " Word template file was" : " Word template files were") + " missing or changed on disk and " + (count === 1 ? "is" : "are") + " not in this backup.";
}
