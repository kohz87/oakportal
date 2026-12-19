"use client";

import { useMemo, type ReactNode } from "react";
import { ColumnsChooser, TableToolbar, DataTable, Pill, type DataColumn, type DataTableSort } from "@/components/ui";
import { useColumnVisibility } from "@/components/ui/use-column-visibility";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { BILLING_BULK_LIMIT } from "@/server/billing/billing-limits";
import { BILLING_COLUMN_OPTIONS, BILLING_DEFAULT_COLUMNS, BILLING_TABLE_ID } from "../_lib/billing-columns";
import { toBillingRowView, type BillingRowView } from "../_lib/to-billing-row-view";
import { useBillingSelection } from "../_lib/use-billing-selection";
import { BillingRowActions } from "./BillingRowActions";
import { BillingRowCell } from "./BillingRowCell";
import { BillingSelectAll } from "./BillingSelectAll";

// Relative column widths: they keep their place when a filter leaves no rows.
const COLUMN_WIDTHS = { timingLabel: "7.5rem", companyName: 18, familyName: 11, serviceName: 15, feeDescription: 18, periodLabel: "9rem", expectedLabel: "7rem", amountLabel: "6.5rem", statusLabel: "7.5rem", billedLabel: "7rem" };

export interface BillingTableProps {
  rows: OccurrenceDto[];
  emptyText: string;
  emptyHint?: string;
  /** The Clear button under the empty text when a search or filter emptied the table. */
  emptyAction?: ReactNode;
  /** The "Filtered by" chips under the toolbar. */
  filtersLine?: ReactNode;
  /** The search box, at the left of the card's toolbar. */
  search: ReactNode;
  /** The "..." filters menu, at the right of the toolbar before Columns. */
  more: ReactNode;
  /** The order of the list (the page sorts it before cutting the page) and the link the headers sort from. */
  sort?: DataTableSort;
  /** The amount totals under the table, by column key. */
  totals?: Readonly<Record<string, ReactNode>>;
  totalsLabel?: string;
}

// The billing table card body: a toolbar (search and filters, Columns chooser), a checkbox per open row (no select column
// when none is open), one status pill and Waive per row (other actions open from the company name).
export function BillingTable({ rows, emptyText, emptyHint, emptyAction, filtersLine, search, more, sort, totals, totalsLabel }: BillingTableProps) {
  const views = useMemo(() => rows.map(toBillingRowView), [rows]);
  const [visible, setVisible] = useColumnVisibility(BILLING_TABLE_ID, BILLING_COLUMN_OPTIONS, BILLING_DEFAULT_COLUMNS);
  const { selected, toggle } = useBillingSelection();
  const anyOpen = views.some((row) => row.status === "OPEN");

  const columns: DataColumn<BillingRowView>[] = [
    {
      key: "select",
      label: "Select",
      width: "nowrap",
      sortable: false,
      render: (row) =>
        row.status !== "OPEN" ? null : (
          <input
            type="checkbox"
            aria-label={"Select " + row.companyName + " " + row.feeDescription}
            checked={selected.includes(row.id)}
            disabled={!selected.includes(row.id) && selected.length >= BILLING_BULK_LIMIT}
            onChange={() => toggle(row.id)}
          />
        ),
    },
    { key: "timingLabel", label: "Timing", width: "nowrap" },
    { key: "companyName", label: "Company", render: (row) => <BillingRowCell row={row} />, title: (row) => row.companyName },
    { key: "familyName", label: "Family" },
    { key: "serviceName", label: "Service" },
    { key: "feeDescription", label: "Fee line", render: (row) => <span>{row.feeDescription}</span>, title: (row) => row.feeDescription, sub: (row) => (row.isTiered ? "Tiered by quantity" : null) },
    { key: "periodLabel", label: "Period", width: "nowrap" },
    { key: "expectedLabel", label: "Expected", width: "nowrap" },
    { key: "amountLabel", label: "Amount", numeric: true, width: "nowrap" },
    { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
    { key: "billedLabel", label: "Billed date", width: "nowrap" },
  ];

  return (
    <div className="stack billing-table">
      <TableToolbar search={search} more={more} columns={<ColumnsChooser tableId={BILLING_TABLE_ID} columns={BILLING_COLUMN_OPTIONS} value={visible} onChange={setVisible} />} />
      {filtersLine}
      <BillingSelectAll rows={views} />
      <DataTable
        tableId={BILLING_TABLE_ID}
        columns={columns}
        rows={views}
        rowKey={(row) => row.id}
        visibleKeys={anyOpen ? ["select", ...visible] : visible}
        columnWidths={COLUMN_WIDTHS}
        keepKeys={["timingLabel", "companyName", "amountLabel", "statusLabel"]}
        hideFirst={["familyName", "billedLabel", "serviceName", "expectedLabel", "periodLabel", "feeDescription"]}
        sort={sort}
        totals={totals}
        totalsLabel={totalsLabel}
        emptyText={emptyText}
        emptyHint={emptyHint}
        emptyAction={emptyAction}
        rowActions={(row) => <BillingRowActions row={row} />}
      />
    </div>
  );
}
