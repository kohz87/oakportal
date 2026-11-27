"use client";

import { useState } from "react";
import { DataTable, Pill, SearchBox, useColumnVisibility, type DataColumn, type SelectOption } from "@/components/ui";
import { TableTools } from "../../_components/TableTools";
import type { MemberRow } from "../_lib/to-member-rows";
import { USER_COLUMN_OPTIONS, USER_TABLE_ID } from "../_lib/user-columns";
import { MemberIdentity } from "./MemberIdentity";
import { MemberRowActions } from "./MemberRowActions";

export interface UsersTableProps {
  rows: MemberRow[];
  roles: readonly SelectOption[];
  canUpdate: boolean;
  canRemove: boolean;
}

const COLUMNS: DataColumn<MemberRow>[] = [
  { key: "name", label: "User", render: (row) => <MemberIdentity row={row} /> },
  { key: "roleName", label: "Role", render: (row) => <Pill tone="blue">{row.roleName}</Pill> },
  { key: "companiesLabel", label: "Companies" },
  { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "lastLabel", label: "Last login" },
];

// One row per person in this workspace: a search box and Columns chooser above, and one Edit (pen) button per row.
export function UsersTable({ rows, roles, canUpdate, canRemove }: UsersTableProps) {
  const [q, setQ] = useState("");
  const [visible, setVisible] = useColumnVisibility(USER_TABLE_ID, USER_COLUMN_OPTIONS);
  const needle = q.trim().toLowerCase();
  const shown = needle ? rows.filter((row) => (row.name + " " + row.email).toLowerCase().includes(needle)) : rows;
  const showActions = canUpdate || canRemove;
  return (
    <div className="stack">
      <TableTools
        left={<SearchBox placeholder="Search by name or email" value={q} onChange={(event) => setQ(event.target.value)} />}
        tableId={USER_TABLE_ID}
        columns={USER_COLUMN_OPTIONS}
        value={visible}
        onChange={setVisible}
      />
      <DataTable
        columns={COLUMNS}
        rows={shown}
        rowKey={(row) => row.userId}
        visibleKeys={visible}
        emptyText="No users yet"
        rowActions={
          showActions
            ? (row) => <MemberRowActions member={row} roles={roles} canUpdate={canUpdate} canRemove={canRemove} />
            : undefined
        }
      />
    </div>
  );
}
