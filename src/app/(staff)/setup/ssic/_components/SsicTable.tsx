import { DataTable, type DataColumn } from "@/components/ui";
import type { SsicRow } from "@/server/ssic/list-ssic-codes";
import type { ReactNode } from "react";
import { SsicArchiveButton } from "./SsicArchiveButton";
import { SsicFormDialog } from "./SsicFormDialog";

export interface SsicTableProps {
  rows: SsicRow[];
  archivedView: boolean;
  /** Edit needs catalog:update. */
  canEdit?: boolean;
  /** Archive needs catalog:delete; Restore needs catalog:update. */
  canArchive?: boolean;
  emptyText?: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
}

const COLUMNS: readonly DataColumn<SsicRow>[] = [
  { key: "code", label: "Code", render: (row) => <b>{row.code}</b> },
  { key: "description", label: "Description" },
];

// The SSIC codes on the Setup page: Edit and Archive (Restore, in the archived view) for the people who hold the matching catalog permission.
export function SsicTable({ rows, archivedView, canEdit = true, canArchive = true, emptyText = "No SSIC codes yet", emptyHint, emptyAction }: SsicTableProps) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.id}
      rowActions={(row) => (
        <>
          {canEdit ? <SsicFormDialog ssic={{ id: row.id, code: row.code, description: row.description }} triggerLabel="Edit" triggerIcon="pen" /> : null}
          {canArchive ? <SsicArchiveButton ssicId={row.id} code={row.code} archived={archivedView} /> : null}
        </>
      )}
      emptyText={emptyText}
      emptyHint={emptyHint}
      emptyAction={emptyAction}
    />
  );
}
