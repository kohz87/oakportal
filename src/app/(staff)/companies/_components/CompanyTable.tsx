"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Button, DataTable, describeEmpty, EditRowLink, EmptyClear, type DataColumn, type DataTableSort, Pill, ColumnsChooser, TableToolbar, useColumnVisibility, type SelectOption } from "@/components/ui";
import { pruneSelection } from "@/lib/sort/prune-selection";
import { isNotYetIncorporated, NOT_YET_INCORPORATED_TEXT } from "@/lib/labels/is-not-yet-incorporated";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { listCompanies } from "@/server/companies/list-companies";
import { fyeLabel } from "@/lib/labels/fye-label";
import { riskLabel } from "@/lib/labels/risk-label";
import { riskTone } from "@/lib/labels/risk-tone";
import { stageLabel } from "@/lib/labels/stage-label";
import { stageTone } from "@/lib/labels/stage-tone";
import { toCompanyRowView, type CompanyRowView } from "../_lib/to-company-row-view";
import { CompanyBulkBar } from "./CompanyBulkBar";
import { CompanyMoreMenu } from "./CompanyMoreMenu";

export type CompanyListRow = Awaited<ReturnType<typeof listCompanies>>["rows"][number];

const COLUMNS: DataColumn<CompanyRowView>[] = [
  { key: "name", label: "Company", render: (row) => row.name, sub: (row) => (isNotYetIncorporated(row.incorporationDate) ? row.uen + " · " + NOT_YET_INCORPORATED_TEXT : row.uen), title: (row) => row.name },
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
  { key: "status", label: "ACRA status", render: (row) => (isNotYetIncorporated(row.incorporationDate) ? humanizeEnum(row.status) + " · " + NOT_YET_INCORPORATED_TEXT : humanizeEnum(row.status)) },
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
const SELECT_COLUMN: DataColumn<CompanyRowView> = { key: "select", label: "Select", width: "nowrap", sortable: false };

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
  /** The filter chips beside the search box ("My companies"). */
  filters: ReactNode;
  /** The search text and the filters that are on, so an empty result names them. */
  searchText?: string;
  /** The order of the list (the page sorts it on the server, before cutting the page) and the link its headers sort from. */
  sort?: DataTableSort;
  filterLabels: string[];
  /** The list with no search and no filters, for the Clear button under an empty result. */
  clearHref: string;
}

// Companies list as in the mockup: company (bold name, UEN under it), stage, risk, FYE and owner by default; the other
// nine columns come from Columns. The whole row opens the company; Edit opens the edit form. The Views menu holds
// "My companies", saved views and bulk selection (a tick-box column at the start, then the bulk bar over the page).
export function CompanyTable({ rows, ownerOptions, canUpdate, canDelete, search, views: viewsMenu, filters, searchText, sort, filterLabels, clearHref }: CompanyTableProps) {
  const [selecting, setSelecting] = useState(false);
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const empty = describeEmpty({
    noun: "companies",
    search: searchText,
    filters: filterLabels,
    firstRun: { title: "No companies to show", hint: "Add a company or upload a BizFile to start. If you already have companies, change the company selector." },
  });
  const views = useMemo(() => rows.map(toCompanyRowView), [rows]);
  // Ticks only count for rows on screen: after a page, sort or filter change, ticked companies that are no longer shown drop out of the selection.
  const [ticked, setTicked] = useState<string[]>([]);
  const shownIds = useMemo(() => new Set(views.map((row) => row.id)), [views]);
  const selected = useMemo(() => pruneSelection(ticked, shownIds), [ticked, shownIds]);
  const clearSelection = useCallback(() => setTicked([]), []);
  const toggle = (id: string) => setTicked(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  const selectColumn: DataColumn<CompanyRowView> = {
    ...SELECT_COLUMN,
    render: (row) => <input type="checkbox" aria-label={"Select " + row.name} checked={selected.includes(row.id)} onChange={() => toggle(row.id)} />,
  };
  const allTicked = views.length > 0 && views.every((row) => selected.includes(row.id));
  const bulk = canUpdate || canDelete;
  const showSelect = bulk && selecting;
  // "Not yet incorporated" is said once: under the name, unless the ACRA status column is on and says it there.
  const base = visible.includes("status") ? COLUMNS.map((column) => (column.key === "name" ? { ...column, sub: (row: CompanyRowView) => row.uen } : column)) : COLUMNS;
  const columns = showSelect ? [selectColumn, ...base] : base;
  return (
    <>
      <TableToolbar
        search={search}
        filters={filters}
        more={
          <>
            {showSelect ? (
              <Button size="sm" variant="ghost" onClick={() => setTicked(allTicked ? [] : views.map((row) => row.id))} disabled={views.length === 0}>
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
            >
              {viewsMenu}
            </CompanyMoreMenu>
          </>
        }
        columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />}
      />
      <DataTable
        columns={columns}
        visibleKeys={showSelect ? ["select", ...visible] : visible}
        columnWidths={COLUMN_WIDTHS}
        reservePx={360}
        sort={sort}
        rows={views}
        rowKey={(row) => row.id}
        rowHref={(row) => "/companies/" + row.id}
        rowActions={(row) => <EditRowLink href={`/companies/${row.id}/edit`} label={`Edit ${row.name}`} />}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={clearHref} />}
      />
      {/* The bar floats over the page, so it sits after the table: the toolbar must stay the table's next sibling. */}
      {showSelect && selected.length > 0 ? (
        <CompanyBulkBar ids={selected} ownerOptions={ownerOptions} canUpdate={canUpdate} canDelete={canDelete} onDone={clearSelection} />
      ) : null}
    </>
  );
}
