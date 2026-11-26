import { DataTable, Pill, type DataColumn, type SelectOption } from "@/components/ui";
import type { MemberRow } from "../_lib/to-member-rows";
import { MemberIdentity } from "./MemberIdentity";
import { MemberRowActions } from "./MemberRowActions";

export interface UsersTableProps {
  rows: MemberRow[];
  roles: readonly SelectOption[];
  canUpdate: boolean;
  canRemove: boolean;
}

// One row per person in this workspace, with the actions the signed-in person may use.
export function UsersTable({ rows, roles, canUpdate, canRemove }: UsersTableProps) {
  const columns: DataColumn<MemberRow>[] = [
    { key: "name", label: "User", render: (row) => <MemberIdentity row={row} /> },
    { key: "roleName", label: "Role", render: (row) => <Pill tone="blue">{row.roleName}</Pill> },
    { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
    { key: "lastLabel", label: "Last sign-in" },
  ];
  const showActions = canUpdate || canRemove;
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.userId}
      emptyText="No users yet"
      rowActions={
        showActions
          ? (row) => <MemberRowActions member={row} roles={roles} canUpdate={canUpdate} canRemove={canRemove} />
          : undefined
      }
    />
  );
}
