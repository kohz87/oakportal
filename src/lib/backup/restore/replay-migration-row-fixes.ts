import type { BackupRow } from "./restore-types";

// A migration that changes rows as well as the schema can be on the safe list only when a restore makes the same change to a
// backup from before it. Each entry here does that, in memory, before the rows are put back.
const ROW_FIXES: readonly { migration: string; apply: (rows: Record<string, BackupRow[]>) => void }[] = [
  {
    // The reminder before expiry now works without "remind every": it is switched off on drafts and envelopes already out that had
    // regular reminders off, so a restore does not start sending mail nobody asked for.
    migration: "20261212230000_esigning_review",
    apply: (rows) => {
      for (const row of rows.EsigningEnvelope ?? []) {
        const open = row.status === "DRAFT" || row.status === "SENT" || row.status === "IN_PROGRESS";
        if (open && (row.reminderFrequencyDays ?? null) === null) row.expiryWarningDays = null;
      }
    },
  },
];

// Changes the rows of a backup made at `backupMigration` the way the later migrations changed the live ones.
export function replayMigrationRowFixes(rows: Record<string, BackupRow[]>, backupMigration: string | null): void {
  if (backupMigration === null) return;
  for (const fix of ROW_FIXES) if (backupMigration < fix.migration) fix.apply(rows);
}
