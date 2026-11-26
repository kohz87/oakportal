"use client";

import { Avatar, CompanyMark, DataTable, EditRowLink, type DataColumn, Pill, ColumnsChooser, useColumnVisibility } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { listCompanies } from "@/server/companies/list-companies";
import { fyeLabel } from "@/lib/labels/fye-label";
import { riskLabel } from "@/lib/labels/risk-label";
import { riskTone } from "@/lib/labels/risk-tone";
import { stageLabel } from "@/lib/labels/stage-label";
import { stageTone } from "@/lib/labels/stage-tone";

export type CompanyListRow = Awaited<ReturnType<typeof listCompanies>>["rows"][number];

const COLUMNS: DataColumn<CompanyListRow>[] = [
  {
    key: "name",
    label: "Company",
    render: (row) => (
      <span className="co-cell">
        <CompanyMark id={row.id} name={row.name} />
        <b>{row.name}</b>
      </span>
    ),
  },
  { key: "uen", label: "UEN", width: "nowrap" },
  { key: "entityType", label: "Type", render: (row) => humanizeEnum(row.entityType) },
  {
    key: "stage",
    label: "Stage",
    render: (row) => <Pill tone={stageTone(row.stage)}>{stageLabel(row.stage)}</Pill>,
  },
  {
    key: "riskRating",
    label: "Risk",
    render: (row) => <Pill tone={riskTone(row.riskRating)}>{riskLabel(row.riskRating)}</Pill>,
  },
  {
    key: "financialYearEnd",
    label: "FYE",
    render: (row) => fyeLabel(row.financialYearEnd.day, row.financialYearEnd.month) ?? "—",
  },
  { key: "officerCount", label: "Officers", numeric: true },
  { key: "shareholderCount", label: "Shareholders", numeric: true },
  { key: "status", label: "ACRA status", render: (row) => humanizeEnum(row.status) },
  {
    key: "ownerName",
    label: "Owner",
    render: (row) =>
      row.ownerName ? (
        <span className="co-cell">
          <Avatar name={row.ownerName} />
          {row.ownerName}
        </span>
      ) : (
        <span className="mut">—</span>
      ),
  },
];

// Bumped from "companies" so the new UEN, Type, Officers and Shareholders columns show for people with a saved choice.
const TABLE_ID = "companies-v2";
const OPTIONAL_KEYS: readonly string[] = ["status"];
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "name" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key).filter((key) => !OPTIONAL_KEYS.includes(key));

export interface CompanyTableProps {
  rows: CompanyListRow[];
}

// Companies list: name, UEN, type, stage, risk, year end, officer and shareholder counts, owner. The company name links to the company page; Edit opens the edit form. The Columns button picks
// which columns show, and the choice is remembered in this browser.
export function CompanyTable({ rows }: CompanyTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="acts table-tools">
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => `/companies/${row.id}`}
        rowActions={(row) => <EditRowLink href={`/companies/${row.id}/edit`} label={`Edit ${row.name}`} />}
        emptyText="No companies match"
        emptyHint="Try another search, or pick a different stage."
      />
    </>
  );
}
