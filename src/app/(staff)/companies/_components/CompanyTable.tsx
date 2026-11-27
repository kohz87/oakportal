"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Avatar, Button, CompanyMark, DataTable, EditRowLink, type DataColumn, Pill, ColumnsChooser, useColumnVisibility, type SelectOption } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { listCompanies } from "@/server/companies/list-companies";
import { fyeLabel } from "@/lib/labels/fye-label";
import { riskLabel } from "@/lib/labels/risk-label";
import { riskTone } from "@/lib/labels/risk-tone";
import { stageLabel } from "@/lib/labels/stage-label";
import { stageTone } from "@/lib/labels/stage-tone";
import { toCompanyRowView, type CompanyRowView } from "../_lib/to-company-row-view";
import { CompanyBulkBar } from "./CompanyBulkBar";

export type CompanyListRow = Awaited<ReturnType<typeof listCompanies>>["rows"][number];

const COLUMNS: DataColumn<CompanyRowView>[] = [
  { key: "select", label: "", width: "nowrap" },
  {
    key: "name",
    label: "Company",
    render: (row) => (
      <Link href={`/companies/${row.id}`} className="co-cell">
        <CompanyMark id={row.id} name={row.name} />
        <b>{row.name}</b>
      </Link>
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
  { key: "address", label: "Address", render: (row) => row.address ?? "—" },
  { key: "currency", label: "Currency", render: (row) => row.currency ?? "—", width: "nowrap" },
  { key: "paidUpCapital", label: "Paid-up capital", numeric: true, width: "nowrap" },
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

// Bumped from "companies-v2" so the Address, Currency and Paid-up capital choices start hidden for everyone.
const TABLE_ID = "companies-v3";
const OPTIONAL_KEYS: readonly string[] = ["status", "address", "currency", "paidUpCapital"];
// The select column is always shown and is not part of the chooser.
const OPTIONS = COLUMNS.filter((column) => column.key !== "select").map((column) => ({ key: column.key, label: column.label, required: column.key === "name" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key).filter((key) => !OPTIONAL_KEYS.includes(key));

export interface CompanyTableProps {
  rows: CompanyListRow[];
  /** Unassigned plus every workspace member, for the bulk owner picker. */
  ownerOptions: readonly SelectOption[];
  canUpdate: boolean;
  canDelete: boolean;
}

// Companies list: name, UEN, type, stage, risk, year end, officer and shareholder counts, owner; Address, Currency,
// Paid-up capital and ACRA status can be added. The company name links to the company page; Edit opens the edit form.
// The Columns button picks which columns show (remembered in this browser). Ticking companies shows the bulk bar.
export function CompanyTable({ rows, ownerOptions, canUpdate, canDelete }: CompanyTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const views = useMemo(() => rows.map(toCompanyRowView), [rows]);
  const [selected, setSelected] = useState<string[]>([]);
  const clearSelection = useCallback(() => setSelected([]), []);
  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  const allTicked = views.length > 0 && selected.length === views.length;
  const columns = COLUMNS.map((column) =>
    column.key === "select"
      ? {
          ...column,
          render: (row: CompanyRowView) => (
            <input type="checkbox" aria-label={"Select " + row.name} checked={selected.includes(row.id)} onChange={() => toggle(row.id)} />
          ),
        }
      : column,
  );
  const bulk = canUpdate || canDelete;
  return (
    <>
      <div className="acts table-tools">
        {bulk ? (
          <Button variant="ghost" onClick={() => setSelected(allTicked ? [] : views.map((row) => row.id))} disabled={views.length === 0}>
            {allTicked ? "Clear selection" : "Select all shown"}
          </Button>
        ) : null}
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      {bulk && selected.length > 0 ? (
        <CompanyBulkBar ids={selected} ownerOptions={ownerOptions} canUpdate={canUpdate} canDelete={canDelete} onDone={clearSelection} />
      ) : null}
      <DataTable
        columns={columns}
        visibleKeys={bulk ? ["select", ...visible] : visible}
        rows={views}
        rowKey={(row) => row.id}
        rowActions={(row) => <EditRowLink href={`/companies/${row.id}/edit`} label={`Edit ${row.name}`} />}
        emptyText="No companies match"
        emptyHint="Try another search, or pick a different stage."
      />
    </>
  );
}
