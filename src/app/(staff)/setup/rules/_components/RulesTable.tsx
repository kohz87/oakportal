"use client";

import { DataTable, Pill, type DataColumn, ColumnsChooser, useColumnVisibility } from "@/components/ui";
import { RULE_COLUMN_OPTIONS } from "../_lib/rule-column-options";
import type { RuleListRow } from "../_lib/rule-list-row";

const TABLE_ID = "setup-rules";

// The deadline rules list. Each code opens the rule's own page.
export function RulesTable({ rows }: { rows: RuleListRow[] }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, RULE_COLUMN_OPTIONS);
  const columns: DataColumn<RuleListRow>[] = [
    { key: "code", label: "Code", width: "nowrap" },
    { key: "name", label: "Rule" },
    { key: "authority", label: "Authority" },
    {
      key: "currentVersion",
      label: "Current version",
      render: (row) => (row.currentVersion === null ? "Not published" : "Version " + row.currentVersion),
    },
    {
      key: "hasDraft",
      label: "Draft",
      render: (row) => (row.hasDraft ? <Pill tone="amber">Draft open</Pill> : <Pill tone="grey">No draft</Pill>),
    },
  ];
  return (
    <>
      <div className="acts">
        <ColumnsChooser tableId={TABLE_ID} columns={RULE_COLUMN_OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/setup/rules/" + row.id}
        visibleKeys={visible}
        emptyText="No deadline rules yet"
        emptyHint="Add one from scratch or from a reviewed preset."
      />
    </>
  );
}
