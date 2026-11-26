import { DataTable, Pill, type DataColumn } from "@/components/ui";
import type { BackupDisplayRow } from "../_lib/backup-rows";
import { BackupRowActions } from "./BackupRowActions";

const COLUMNS: readonly DataColumn<BackupDisplayRow>[] = [
  {
    key: "name",
    label: "Backup",
    render: (row) => (
      <>
        <b>{row.name}</b>
        {row.errorMessage ? <span className="s">{row.errorMessage}</span> : null}
      </>
    ),
  },
  { key: "statusLabel", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "sizeText", label: "Size", numeric: true, width: "nowrap" },
  { key: "records", label: "Records", numeric: true },
  { key: "files", label: "Files", numeric: true },
  { key: "created", label: "Created", width: "nowrap" },
];

// The backup list, newest first. The rows are display rows (see backup-rows.ts).
export function BackupsTable({ rows }: { rows: readonly BackupDisplayRow[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.id}
      rowActions={(row) => <BackupRowActions backupId={row.id} completed={row.completed} locked={row.locked} />}
      emptyText="No backups yet"
      emptyHint="Back up now makes the first copy of this workspace."
    />
  );
}
