import { formatBytes } from "@/lib/backup/format-bytes";
import { leftOutCount } from "@/lib/backup/left-out-count";
import { isLockedMimeType } from "@/lib/backup/lock/is-locked-mime-type";
import { recordLimitWarning } from "@/lib/backup/restore/record-limit-warning";
import { countNoun } from "@/lib/labels/count-noun";
import { formatDateTime } from "@/lib/time/format";
import { recordCount } from "./record-count";

export interface BackupSourceRow {
  id: string;
  name: string | null;
  status: string;
  totalSizeBytes: bigint;
  // The records, as text, before packing.
  databaseSizeBytes: bigint;
  filesCount: number;
  manifestJson: unknown;
  errorMessage: string | null;
  createdAt: Date;
  storedFile?: { mimeType: string } | null;
}

export interface BackupDisplayRow {
  id: string;
  name: string;
  status: string;
  statusLabel: string;
  statusTone: BackupTone;
  sizeText: string;
  records: number;
  files: number;
  created: string;
  /** Size in bytes and creation time as numbers, so Size and Created sort by value and not by the words shown. */
  sizeBytes: number;
  createdAtMs: number;
  errorMessage: string | null;
  // Why a backup beyond the number to keep is still there.
  keptText: string | null;
  completed: boolean;
  locked: boolean;
  // Copying to SharePoint comes after launch, so every row reads "—" for now.
  sharepoint: string;
}

type BackupTone = "green" | "amber" | "blue" | "red";

const STATUS_DISPLAY: Record<string, { label: string; tone: BackupTone }> = {
  COMPLETED: { label: "Completed", tone: "green" },
  IN_PROGRESS: { label: "In progress", tone: "blue" },
  PENDING: { label: "In progress", tone: "blue" },
  FAILED: { label: "Failed", tone: "red" },
};

// The backup list as the screen shows it: formatted sizes, dates and counts. keptWholeId: see splitSurplusBackups.
export function backupRows(rows: readonly BackupSourceRow[], keptWholeId: string | null = null): BackupDisplayRow[] {
  return rows.map((row) => {
    const leftOut = row.status === "COMPLETED" ? leftOutCount(row.manifestJson) : 0;
    const display = leftOut > 0 ? { label: "Completed, " + countNoun(leftOut, "file") + " missing", tone: "amber" as const } : (STATUS_DISPLAY[row.status] ?? { label: row.status, tone: "blue" as const });
    return {
      id: row.id,
      name: row.name ?? "Backup",
      status: row.status,
      statusLabel: display.label,
      statusTone: display.tone,
      sizeText: formatBytes(row.totalSizeBytes),
      records: recordCount(row.manifestJson),
      files: row.filesCount,
      created: formatDateTime(row.createdAt),
      sizeBytes: Number(row.totalSizeBytes),
      createdAtMs: row.createdAt.getTime(),
      errorMessage: [row.errorMessage, row.status === "COMPLETED" ? recordLimitWarning(Number(row.databaseSizeBytes)) : null].filter(Boolean).join(" ") || null,
      keptText: row.id === keptWholeId ? "Kept beyond the number to keep: it is the last backup with every file." : null,
      completed: row.status === "COMPLETED",
      locked: isLockedMimeType(row.storedFile?.mimeType ?? null),
      sharepoint: "—",
    };
  });
}
