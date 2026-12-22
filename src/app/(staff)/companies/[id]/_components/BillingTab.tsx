import { ButtonLink, Card, DataTable, EmptyState, Pager, Pill, type DataColumn } from "@/components/ui";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import { withSortParams } from "@/lib/sort/with-sort-params";
import type { SortState } from "@/lib/sort/sort-types";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listCompanyFeeLines } from "@/server/billing/fee-lines/list-company-fee-lines";
import { listCompanyBilling } from "@/server/billing/list/list-company-billing";
import { billingTotalsLabel } from "@/app/(staff)/money/billing/_lib/billing-totals-label";
import { billingTotalsText } from "@/app/(staff)/money/billing/_lib/billing-totals-text";
import { toBillingRowView, type BillingRowView } from "@/app/(staff)/money/billing/_lib/to-billing-row-view";
import { QuantityDialog } from "@/app/(staff)/money/billing/_components/QuantityDialog";
import { AgreementsCard } from "./AgreementsCard";
import { BillingDispositionControl } from "./fee-lines/BillingDispositionControl";
import { FeeLineList } from "./fee-lines/FeeLineList";

export interface BillingTabProps {
  companyId: string;
  /** Show the fee lines and the service agreements under the Billing card. */
  showMore?: boolean;
  /** The column the billing lines are ordered by (?sort= on the company page). */
  sort?: SortState;
  /** The page of billing lines, from 1 (?page= on the company page). */
  page?: number;
}

const PAGE_SIZE = 50;
// The lines read for the tab and its totals: every line of a company in practice.
const LINES_READ = 2000;

const COLUMNS: DataColumn<BillingRowView>[] = [
  { key: "feeDescription", label: "Fee line", render: (row) => <b>{row.serviceName}</b>, sub: (row) => row.feeDescription, sortValue: (row) => row.serviceName + " " + row.feeDescription },
  { key: "periodLabel", label: "Period", sortValue: (row) => row.billingPeriodKey },
  { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "amountLabel", label: "Amount", numeric: true, width: "nowrap", sortValue: (row) => row.amountCents },
];

// The company's Billing tab (mockup): the Billing card with fee line, period, status and amount. The card's More
// menu shows one card with the fee lines of every service (add, change, remove), then the service agreements. Tiered rows still open
// keep their quantity entry.
export async function BillingTab({ companyId, showMore = false, sort, page = 1 }: BillingTabProps) {
  const ctx = await requireCtx();
  const [{ items, counts }, services] = await Promise.all([listCompanyBilling(ctx, companyId, LINES_READ), listCompanyFeeLines(ctx, companyId)]);
  const canUpdate = await hasPermission(ctx, "billing", "update");
  const rows = items.map(toBillingRowView);
  // The whole list is put in order, then cut into pages; the totals row counts every line, not only the page.
  const sorted = sortRows(rows, sort, (row, key) => COLUMNS.find((column) => column.key === key)?.sortValue?.(row) ?? (row as unknown as Record<string, unknown>)[key]);
  const tabHref = "/companies/" + companyId + "?tab=billing" + (showMore ? "&more=1" : "");
  return (
    <div className="co-stack">
      <Card
        title="Billing"
        subtitle="Billing lines for this company"
        actions={
          <ButtonLink href={"/companies/" + companyId + "?tab=billing" + (showMore ? "" : "&more=1#billing-fees")} size="sm">
            {showMore ? "Hide fee lines and agreements" : "Show fee lines and agreements"}
          </ButtonLink>
        }
      >
        {rows.length === 0 ? (
          <EmptyState title="No billing yet" description="Fee lines on this company's services make billing lines." />
        ) : (
          <DataTable
            columns={COLUMNS}
            rows={paginateRows(sorted, page, PAGE_SIZE)}
            sort={{ current: sort, baseHref: tabHref, presorted: true }}
            rowKey={(row) => row.id}
            totals={{ amountLabel: billingTotalsText(items) }}
            totalsLabel={billingTotalsLabel(items.length, items.length, counts.all, items.some((row) => row.status === "WAIVED" || row.status === "CANCELLED"))}
            emptyText="No billing yet"
            rowActions={(row) => (
              row.status === "OPEN" && row.isTiered
                ? <QuantityDialog occurrenceId={row.id} summary={row.feeDescription} currentQuantity={row.quantity} />
                : null
            )}
          />
        )}
        <Pager page={page} pageSize={PAGE_SIZE} total={rows.length} baseHref={withSortParams(tabHref, sort)} noun={["billing line", "billing lines"]} label="Billing pages" more={counts.all > items.length} />
      </Card>
      {showMore ? <span id="billing-fees" className="registers-anchor" /> : null}
      {showMore && services.length > 0 ? (
        <Card title="Fee lines" subtitle="What each service bills">
          {services.map((service) => (
            <div key={service.clientServiceId} className="stack co-gap12">
              <b>{service.serviceName}</b>
              <FeeLineList companyId={companyId} clientServiceId={service.clientServiceId} lines={service.lines} />
              {canUpdate ? (
                <BillingDispositionControl
                  companyId={companyId}
                  clientServiceId={service.clientServiceId}
                  serviceName={service.serviceName}
                  disposition={service.billingDisposition}
                  reason={service.billingNotRequiredReason}
                />
              ) : null}
            </div>
          ))}
        </Card>
      ) : null}
      {showMore ? <AgreementsCard companyId={companyId} ctx={ctx} /> : null}
    </div>
  );
}
