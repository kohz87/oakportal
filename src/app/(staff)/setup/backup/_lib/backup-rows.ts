import { formatBytes } from "@/lib/backup/format-bytes";
import { isLockedMimeType } from "@/lib/backup/lock/is-locked-mime-type";
import { formatDateTime } from "@/lib/time/format";
import { recordCount } from "./record-count";

export interface BackupSourceRow {
  id: string;
  name: string | null;
  status: string;
  totalSizeBytes: bigint;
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
  statusTone: "green" | "blue" | "red";
  sizeText: string;
  records: number;
  files: number;
  created: string;
  /** Size in bytes and creation time as numbers, so Size and Created sort by value and not by the words shown. */
  sizeBytes: number;
  createdAtMs: number;
  errorMessage: string | null;
  completed: boolean;
  locked: boolean;
  // Copying to SharePoint comes after launch, so every row reads "—" for now.
  sharepoint: string;
}

const STATUS_DISPLAY: Record<string, { label: string; tone: "green" | "blue" | "red" }> = {
  COMPLETED: { label: "Completed", tone: "green" },
  IN_PROGRESS: { label: "In progress", tone: "blue" },
  PENDING: { label: "In progress", tone: "blue" },
  FAILED: { label: "Failed", tone: "red" },
};

// The backup list as the screen shows it: formatted sizes, dates and counts.
export function backupRows(rows: readonly BackupSourceRow[]): BackupDisplayRow[] {
  return rows.map((row) => {
    const display = STATUS_DISPLAY[row.status] ?? { label: row.status, tone: "blue" as const };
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
      errorMessage: row.errorMessage,
      completed: row.status === "COMPLETED",
      locked: isLockedMimeType(row.storedFile?.mimeType ?? null),
      sharepoint: "—",
    };
  });
}
