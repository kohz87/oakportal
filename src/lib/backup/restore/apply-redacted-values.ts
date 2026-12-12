import { REDACTED_COLUMNS } from "@/server/backups/redact-backup-rows";
import type { RedactedCapture } from "./capture-redacted-values";
import { REDACTED_HASH_COLUMNS } from "./redacted-hash-columns";
import type { BackupRow } from "./restore-types";

// Redacted secrets: a backup never holds the clear link copies or message bodies. When the row exists now and its lookup hash is
// the same as the backup's, the current value is kept (the link still works). Otherwise the column stays empty, because a copy
// that does not match the hash would give staff a dead link. Returns how many values were kept and how many rows were left empty.
export function applyRedactedValues(rows: Record<string, BackupRow[]>, capture: RedactedCapture): { kept: number; leftEmpty: number } {
  let kept = 0;
  let leftEmpty = 0;
  for (const [model, columns] of Object.entries(REDACTED_COLUMNS)) {
    const hash = REDACTED_HASH_COLUMNS[model];
    const live = capture.get(model);
    for (const row of rows[model] ?? []) {
      const current = live?.get(String(row.id));
      const sameLink = current !== undefined && (hash === null || row[hash] === current[hash]);
      let rowEmpty = false;
      for (const column of Object.keys(columns)) {
        const value = current?.[column];
        const blank = value === null || value === undefined || value === "";
        if (sameLink && !blank) {
          row[column] = value;
          kept += 1;
        } else if (row[column] === columns[column] && (hash === null ? current === undefined : row[hash] !== null && row[hash] !== undefined)) {
          rowEmpty = true;
        }
      }
      if (rowEmpty) leftEmpty += 1;
    }
  }
  return { kept, leftEmpty };
}
