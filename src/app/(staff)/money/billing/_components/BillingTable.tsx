"use client";

import { useCallback, useMemo, useState } from "react";
import { Button, ColumnsChooser, DataTable, Pill, type DataColumn } from "@/components/ui";
import { useColumnVisibility } from "@/components/ui/use-column-visibility";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { BILLING_COLUMN_OPTIONS, BILLING_DEFAULT_COLUMNS, BILLING_TABLE_ID } from "../_lib/billing-columns";
import { toBillingRowView, type BillingRowView } from "../_lib/to-billing-row-view";
import { BillingBulkBar } from "./BillingBulkBar";
import { BILLING_BULK_LIMIT } from "@/server/billing/billing-limits";
import { DeferDialog } from "./DeferDialog";
import { QuantityDialog } from "./QuantityDialog";
import { ReopenButton } from "./ReopenButton";
import { WaiveDialog } from "./WaiveDialog";

export interface BillingTableProps {
  rows: OccurrenceDto[];
  defaultBilledDate: string;
  emptyText: string;
}

// The billing table: a checkbox per open row for bulk billing, a column chooser, and Waive, Defer or Reopen per row.
export function BillingTable({ rows, defaultBilledDate, emptyText }: BillingTableProps) {
  const views = useMemo(() => rows.map(toBillingRowView), [rows]);
  const [visible, setVisible] = useColumnVisibility(BILLING_TABLE_ID, BILLING_COLUMN_OPTIONS, BILLING_DEFAULT_COLUMNS);
  const [selected, setSelected] = useState<string[]>([]);
  const clearSelection = useCallback(() => setSelected([]), []);
  const toggle = useCallback((id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }, []);
  // At most BILLING_BULK_LIMIT rows go in one bulk request, so Select all stops there.
  const openIds = views.filter((row) => row.status === "OPEN").map((row) => row.id).slice(0, BILLING_BULK_LIMIT);
  const selectAll = () => setSelected((current) => (current.length === openIds.length ? [] : openIds));

  const columns: DataColumn<BillingRowView>[] = [
    {
      key: "select",
      label: "",
      width: "nowrap",
      render: (row) => (row.status === "OPEN" ? (
        <input
          type="checkbox"
          aria-label={"Select " + row.companyName + " " + row.feeDescription}
          checked={selected.includes(row.id)}
          disabled={!selected.includes(row.id) && selected.length >= BILLING_BULK_LIMIT}
          onChange={() => toggle(row.id)}
        />
      ) : null),
    },
    { key: "companyName", label: "Company", render: (row) => <b>{row.companyName}</b> },
    { key: "serviceName", label: "Service", render: (row) => <span>{row.serviceName}</span> },
    { key: "familyName", label: "Family" },
    { key: "feeDescription", label: "Fee line", render: (row) => <span className="stack"><span>{row.feeDescription}</span><span className="mut">{row.isTiered ? "Tiered by quantity" : ""}</span></span> },
    { key: "timingLabel", label: "Timing" },
    { key: "periodLabel", label: "Period" },
    {
      key: "expectedLabel",
      label: "Expected",
      width: "nowrap",
      render: (row) => <span className="stack"><span>{row.expectedLabel}</span>{row.stateLabel ? <Pill tone={row.stateTone}>{row.stateLabel}</Pill> : null}</span>,
    },
    { key: "amountLabel", label: "Amount", numeric: true, width: "nowrap" },
    { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
    { key: "billedLabel", label: "Billed date", width: "nowrap" },
  ];

  return (
    <div className="stack">
      <div className="acts">
        <ColumnsChooser tableId={BILLING_TABLE_ID} columns={BILLING_COLUMN_OPTIONS} value={visible} onChange={setVisible} />
        <Button variant="ghost" onClick={selectAll} disabled={openIds.length === 0}>
          {selected.length === openIds.length && openIds.length > 0 ? "Clear selection" : openIds.length === BILLING_BULK_LIMIT ? "Select first " + BILLING_BULK_LIMIT + " open" : "Select all open"}
        </Button>
      </div>
      {selected.length > 0 ? (
        <BillingBulkBar ids={selected} defaultBilledDate={defaultBilledDate} onDone={clearSelection} />
      ) : null}
      <DataTable
        columns={columns}
        rows={views}
        rowKey={(row) => row.id}
        visibleKeys={["select", ...visible]}
        emptyText={emptyText}
        rowActions={(row) => (
          row.status === "OPEN" ? (
            <span className="acts">
              {row.isTiered ? <QuantityDialog occurrenceId={row.id} summary={row.companyName} currentQuantity={row.quantity} /> : null}
              <DeferDialog occurrenceId={row.id} currentDate={row.expectedDate} summary={row.companyName} />
              <WaiveDialog occurrenceId={row.id} summary={row.companyName} />
            </span>
          ) : (row.status === "BILLED" || row.status === "WAIVED") ? <ReopenButton occurrenceId={row.id} /> : null
        )}
      />
    </div>
  );
}
