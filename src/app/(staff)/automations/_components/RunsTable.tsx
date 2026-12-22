"use client";

import Link from "next/link";
import { DataTable, Pill, type DataColumn, type PillTone } from "@/components/ui";

export interface RunRow {
  id: string;
  when: string;
  causedBy: string;
  // "Response", "Company" and so on, in words, with its link when there is one.
  subject: string;
  subjectHref: string | null;
  outcome: string;
  outcomeTone: PillTone;
  steps: string;
}

// The run history: when, who caused it, the response, the outcome and the steps in words. Each row opens the run.
export function RunsTable({ rows }: { rows: RunRow[] }) {
  const columns: DataColumn<RunRow>[] = [
    { key: "when", label: "When", width: "nowrap" },
    { key: "causedBy", label: "Caused by", width: "grow" },
    {
      key: "subject",
      label: "Response",
      width: "grow",
      render: (row) => (row.subjectHref ? <Link href={row.subjectHref}>{row.subject}</Link> : row.subject),
    },
    { key: "outcome", label: "Outcome", width: "nowrap", render: (row) => <Pill tone={row.outcomeTone}>{row.outcome}</Pill> },
    { key: "steps", label: "Steps", width: "grow" },
  ];
  return (
    <DataTable
      tableId="automation-runs"
      columns={columns}
      visibleKeys={columns.map((column) => column.key)}
      rows={rows}
      rowKey={(row) => row.id}
      rowHref={(row) => "/automations/runs/" + row.id}
      emptyText="No runs yet"
      emptyHint="A run appears here each time the automation is triggered."
    />
  );
}
