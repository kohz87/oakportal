import { Card, DataTable, type DataColumn } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { moneyTextOrNotSet } from "./money-text-or-not-set";
import { formatMoneyDecimal } from "@/lib/time/format-money-decimal";
import { ShareCapitalEditButton, type ShareCapitalEditButtonProps } from "./ShareCapitalEditButton";
import { sharesText } from "./shares-text";
import { centsToDollarsInput } from "../../_lib/cents-to-dollars-input";

type CapitalRow = {
  id: string;
  shareClass: string;
  shares: string;
  par: string;
  total: string;
  paid: string;
  effective: string;
  edit: ShareCapitalEditButtonProps | null;
};

export interface ShareCapitalCardProps {
  companyId: string;
  view: CompanyView;
  /** Show the Edit action (companies:update). */
  canEdit?: boolean;
}

// The share capital lines. Each live line has its own Edit (for people who may update the company): its shares and amount, saved by
// the line's id with its class, currency and flags kept. A company without lines gets "Add capital", which creates one SGD ordinary line.
export function ShareCapitalCard({ companyId, view, canEdit = false }: ShareCapitalCardProps) {
  const rows: CapitalRow[] = view.shareCapital.map((capital) => ({
    id: capital.id,
    shareClass: humanizeEnum(capital.shareClass),
    shares: sharesText(capital.numberOfShares),
    par: capital.parValue ? formatMoneyDecimal(String(capital.parValue), capital.currency) : "Not set",
    total: moneyTextOrNotSet(capital.totalValueCents, capital.currency),
    paid: capital.isTreasury ? "Treasury" : capital.isPaidUp ? "Paid up" : "Not paid up",
    effective: dateText(capital.effectiveDate),
    edit: canEdit
      ? {
          companyId,
          shareCapitalId: capital.id,
          lineName: [humanizeEnum(capital.shareClass), capital.currency, capital.isTreasury ? "treasury" : capital.isPaidUp ? "paid up" : "not paid up"].join(", "),
          currency: capital.currency,
          amount: centsToDollarsInput(capital.totalValueCents),
          shares: String(capital.numberOfShares),
        }
      : null,
  }));
  const columns: DataColumn<CapitalRow>[] = [
    { key: "shareClass", label: "Class" },
    { key: "shares", label: "Shares", numeric: true },
    { key: "par", label: "Par value", numeric: true },
    { key: "total", label: "Total value", numeric: true },
    { key: "paid", label: "Paid up" },
    { key: "effective", label: "Effective" },
    ...(canEdit ? [{ key: "edit", label: "", sortable: false, render: (row: CapitalRow) => (row.edit ? <ShareCapitalEditButton {...row.edit} /> : null) } satisfies DataColumn<CapitalRow>] : []),
  ];
  return (
    <Card
      title="Share capital"
      subtitle="Classes and values"
      className="co-full"
      actions={
        canEdit && rows.length === 0 ? (
          <ShareCapitalEditButton companyId={companyId} shareCapitalId="" lineName="Ordinary, SGD, paid up" currency="SGD" amount="" shares="" label="Add capital" />
        ) : undefined
      }
    >
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyText="No share capital recorded" />
    </Card>
  );
}
