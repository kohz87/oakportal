import { formatDateTime } from "@/lib/time/format";

export interface RestoreOptionSource {
  id: string;
  name: string | null;
  status: string;
  createdAt: Date;
}

// The completed backups that can be previewed, as select options.
export function restoreOptions(rows: readonly RestoreOptionSource[]): { value: string; label: string }[] {
  return rows
    .filter((row) => row.status === "COMPLETED")
    .map((row) => ({ value: row.id, label: (row.name ?? "Backup") + " · " + formatDateTime(row.createdAt) }));
}
