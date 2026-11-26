import { isLockedMimeType } from "@/lib/backup/lock/is-locked-mime-type";
import { formatDateTime } from "@/lib/time/format";

export interface RestoreOptionSource {
  id: string;
  name: string | null;
  status: string;
  createdAt: Date;
  storedFile?: { mimeType: string } | null;
}

// The completed backups that can be previewed, as select options.
export function restoreOptions(rows: readonly RestoreOptionSource[]): { value: string; label: string; locked: boolean }[] {
  return rows
    .filter((row) => row.status === "COMPLETED")
    .map((row) => ({ value: row.id, label: (row.name ?? "Backup") + " · " + formatDateTime(row.createdAt) + (isLockedMimeType(row.storedFile?.mimeType ?? null) ? " · locked" : ""),
      locked: isLockedMimeType(row.storedFile?.mimeType ?? null),
    }));
}
