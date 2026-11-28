"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Button, DataTable, EditRowLink, type DataColumn, Pill, ColumnsChooser, TableToolbar, useColumnVisibility, type SelectOption } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { listCompanies } from "@/server/companies/list-companies";
import { fyeLabel } from "@/lib/labels/fye-label";
import { riskLabel } from "@/lib/labels/risk-label";
import { riskTone } from "@/lib/labels/risk-tone";
import { stageLabel } from "@/lib/labels/stage-label";
import { stageTone } from "@/lib/labels/stage-tone";
import { companyEmptyText } from "../_lib/company-empty-text";
import { toCompanyRowView, type CompanyRowView } from "../_lib/to-company-row-view";
import { CompanyBulkBar } from "./CompanyBulkBar";
import { CompanyMoreMenu } from "./CompanyMoreMenu";

export type CompanyListRow = Awaited<ReturnType<typeof listCompanies>>["rows"][number];

const COLUMNS: DataColumn<CompanyRowView>[] = [
  { key: "name", label: "Company", render: (row) => row.name, sub: (row) => row.uen },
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
    width: "nowrap",
    render: (row) => fyeLabel(row.financialYearEnd.day, row.financialYearEnd.month) ?? "—",
  },
  { key: "ownerName", label: "Owner", width: "nowrap", render: (row) => row.ownerName ?? "—" },
  { key: "status", label: "ACRA status", render: (row) => humanizeEnum(row.status) },
  { key: "address", label: "Address", render: (row) => row.address ?? "—" },
  { key: "entityType", label: "Type", render: (row) => humanizeEnum(row.entityType) },
  { key: "currency", label: "Currency", render: (row) => row.currency ?? "—", width: "nowrap" },
  { key: "incorporated", label: "Incorporated", width: "nowrap" },
  { key: "officerCount", label: "Officers", numeric: true },
  { key: "shareholderCount", label: "Shareholders", numeric: true },
  { key: "paidUpCapital", label: "Paid-up capital", numeric: true, width: "nowrap" },
  { key: "issuedCapital", label: "Issued capital", numeric: true, width: "nowrap" },
];

// Bumped so the new default (5 of 14 columns, as in the mockup) applies to everyone.
const TABLE_ID = "companies-v4";
const DEFAULT_KEYS = ["name", "stage", "riskRating", "financialYearEnd", "ownerName"];
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "name" }));
// Relative column widths: they keep their place when a search leaves no rows.
const COLUMN_WIDTHS = { name: 21, stage: "8.5rem", riskRating: "7.5rem", financialYearEnd: "7.5rem", ownerName: 13, status: 12, address: 24, entityType: 12, currency: "6rem", incorporated: "7.5rem", officerCount: "5.5rem", shareholderCount: "7.5rem", paidUpCapital: "9rem", issuedCapital: "9rem" };
const SELECT_COLUMN: DataColumn<CompanyRowView> = { key: "select", label: "Select", width: "nowrap" };

export interface CompanyTableProps {
  rows: CompanyListRow[];
  /** Unassigned plus every workspace member, for the bulk owner picker. */
  ownerOptions: readonly SelectOption[];
  canUpdate: boolean;
  canDelete: boolean;
  /** The search box (left of the tools row). */
  search: ReactNode;
  /** Content of the Views menu: "My companies" and saved views. */
  views: ReactNode;
  /** How many of the Views menu filters are set ("My companies"). */
  viewsActive: number;
  /** The search text, so an empty result says nothing matches it. */
  searchText?: string;
}

// Companies list as in the mockup: company (bold name, UEN under it), stage, risk, FYE and owner by default; the other
// nine columns come from Columns. The whole row opens the company; Edit opens the edit form. The Views menu holds
// "My companies", saved views and bulk selection (a tick-box column at the end, then the bulk bar).
export function CompanyTable({ rows, ownerOptions, canUpdate, canDelete, search, views: viewsMenu, viewsActive, searchText }: CompanyTableProps) {
  const [selecting, setSelecting] = useState(false);
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const views = useMemo(() => rows.map(toCompanyRowView), [rows]);
  const [selected, setSelected] = useState<string[]>([]);
  const clearSelection = useCallback(() => setSelected([]), []);
  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  const selectColumn: DataColumn<CompanyRowView> = {
    ...SELECT_COLUMN,
    render: (row) => <input type="checkbox" aria-label={"Select " + row.name} checked={selected.includes(row.id)} onChange={() => toggle(row.id)} />,
  };
  const allTicked = views.length > 0 && selected.length === views.length;
  const bulk = canUpdate || canDelete;
  const showSelect = bulk && selecting;
  const columns = showSelect ? [...COLUMNS, selectColumn] : COLUMNS;
  return (
    <>
      <TableToolbar
        search={search}
        more={
          <>
            {showSelect ? (
              <Button size="sm" variant="ghost" onClick={() => setSelected(allTicked ? [] : views.map((row) => row.id))} disabled={views.length === 0}>
                {allTicked ? "Clear selection" : "Select all shown"}
              </Button>
            ) : null}
            <CompanyMoreMenu
              selecting={selecting}
              onSelecting={(next) => {
                setSelecting(next);
                if (!next) clearSelection();
              }}
              canSelect={bulk}
              activeCount={viewsActive}
            >
              {viewsMenu}
            </CompanyMoreMenu>
          </>
        }
        columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />}
      />
      {showSelect && selected.length > 0 ? (
        <CompanyBulkBar ids={selected} ownerOptions={ownerOptions} canUpdate={canUpdate} canDelete={canDelete} onDone={clearSelection} />
      ) : null}
      <DataTable
        columns={columns}
        visibleKeys={showSelect ? [...visible, "select"] : visible}
        columnWidths={COLUMN_WIDTHS}
        reservePx={360}
        rows={views}
        rowKey={(row) => row.id}
        rowHref={(row) => "/companies/" + row.id}
        rowActions={(row) => <EditRowLink href={`/companies/${row.id}/edit`} label={`Edit ${row.name}`} />}
        emptyText={companyEmptyText(searchText ?? "").text}
        emptyHint={companyEmptyText(searchText ?? "").hint}
      />
    </>
  );
}
