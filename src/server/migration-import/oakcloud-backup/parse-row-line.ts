import { BackupImportError } from "./backup-import-error";
import { scanTopLevelNumbers } from "./scan-top-level-numbers";

// One JSON object per line (Oakcloud's row_to_json output). Members named in preserveNumbers are returned as their exact
// source text. The error never echoes the line, since it may hold personal data.
export function parseRowLine(line: string, preserveNumbers: ReadonlySet<string>): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    throw new BackupImportError("A table row in the backup is damaged");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BackupImportError("A table row in the backup is damaged");
  }
  const row = parsed as Record<string, unknown>;
  if (preserveNumbers.size > 0) {
    for (const [key, text] of scanTopLevelNumbers(line, preserveNumbers)) row[key] = text;
  }
  return row;
}
