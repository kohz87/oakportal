"use client";

import { DataTable, Pill, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import { TableTools } from "../../_components/TableTools";
import type { BackupDisplayRow } from "../_lib/backup-rows";
import { BACKUP_COLUMN_OPTIONS, BACKUP_DEFAULT_COLUMNS, BACKUP_TABLE_ID } from "../_lib/backup-columns";
import { BackupRowActions } from "./BackupRowActions";

const COLUMNS: readonly DataColumn<BackupDisplayRow>[] = [
  {
    key: "name",
    label: "Backup",
    render: (row) => (
      <span className="cell-stack">
        <b>{row.name}</b>
        {row.errorMessage ? <span className="s backup-err">{row.errorMessage}</span> : null}
        {row.keptText ? <span className="s backup-err">{row.keptText}</span> : null}
      </span>
    ),
  },
  { key: "statusLabel", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "sizeText", label: "Size", numeric: true, width: "nowrap" },
  { key: "records", label: "Records", numeric: true },
  { key: "files", label: "Files", numeric: true },
  { key: "created", label: "Created", width: "nowrap" },
  // Copying backups to SharePoint comes after launch (DECISIONS.md), so no backup has a copy yet.
  { key: "sharepoint", label: "SharePoint", render: (row) => <span className="mut">{row.sharepoint}</span> },
];

const SORT_KEYS = ["name", "statusLabel", "sizeText", "records", "files", "created"];

// The backup list, newest first (a column header re-orders it), with the Columns chooser (Records and Files start hidden, as in the mockup).
export function BackupsTable({ rows }: { rows: readonly BackupDisplayRow[] }) {
  const [visible, setVisible] = useColumnVisibility(BACKUP_TABLE_ID, BACKUP_COLUMN_OPTIONS, BACKUP_DEFAULT_COLUMNS);
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) => (key === "sizeText" ? row.sizeBytes : key === "created" ? row.createdAtMs : (row as unknown as Record<string, unknown>)[key]));
  const paged = usePagedRows(sorted, ["backup", "backups"], [sort.current?.key, sort.current?.dir].join("|"));
  return (
    <div className="stack">
      <TableTools tableId={BACKUP_TABLE_ID} columns={BACKUP_COLUMN_OPTIONS} value={visible} onChange={setVisible} />
      <DataTable
        tableId={BACKUP_TABLE_ID}
        columns={COLUMNS}
        rows={paged.rows}
        sort={sort}
        rowKey={(row) => row.id}
        visibleKeys={visible}
        rowActions={(row) => <BackupRowActions backupId={row.id} name={row.name} completed={row.completed} locked={row.locked} />}
        emptyText="No backups yet"
        emptyHint="Back up now makes the first copy of this workspace."
      />
      {paged.pager}
    </div>
  );
}
