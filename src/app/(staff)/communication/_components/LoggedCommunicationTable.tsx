import type { ReactNode } from "react";
import { DataTable, type DataTableSort } from "@/components/ui";
import { communicationColumns } from "../_lib/communication-columns";
import type { CommunicationRow } from "../_lib/to-communication-rows";
import { CommunicationRowActions } from "./CommunicationRowActions";

export interface LoggedCommunicationTableProps {
  rows: readonly CommunicationRow[];
  canLinkCompanies: boolean;
  canEdit: boolean;
  canRemove: boolean;
  /** False on a company's own page. */
  showCompany?: boolean;
  emptyText?: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
  /** Sortable headers (the communication page); small lists on a company or contact page stay in their own order. */
  sort?: DataTableSort;
}

// The calls, meetings and notes table used on the Communication page and on company and contact pages: Logged by and When
// columns, and Open, Edit and Remove on each row.
export function LoggedCommunicationTable({ rows, canLinkCompanies, canEdit, canRemove, showCompany = true, emptyText = "Nothing logged yet", emptyHint = "Log a call, meeting or note against a company.", emptyAction, sort }: LoggedCommunicationTableProps) {
  return (
    <DataTable
      columns={communicationColumns({ canLinkCompanies, log: true, showCompany })}
      rows={rows}
      sort={sort}
      rowKey={(row) => row.id}
      rowActions={(row) => <CommunicationRowActions row={row} canEdit={canEdit} canRemove={canRemove} showCompany={showCompany} />}
      emptyText={emptyText}
      emptyHint={emptyHint}
      emptyAction={emptyAction}
    />
  );
}
