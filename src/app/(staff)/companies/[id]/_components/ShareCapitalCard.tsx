import { Card, DataTable, type DataColumn } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { moneyTextOrNotSet } from "./money-text-or-not-set";
import { formatMoneyDecimal } from "@/lib/time/format-money-decimal";
import { sharesText } from "./shares-text";

type CapitalRow = {
  id: string;
  shareClass: string;
  shares: string;
  par: string;
  total: string;
  paid: string;
  effective: string;
};

export interface ShareCapitalCardProps {
  view: CompanyView;
}

export function ShareCapitalCard({ view }: ShareCapitalCardProps) {
  const rows: CapitalRow[] = view.shareCapital.map((capital) => ({
    id: capital.id,
    shareClass: humanizeEnum(capital.shareClass),
    shares: sharesText(capital.numberOfShares),
    par: capital.parValue ? formatMoneyDecimal(String(capital.parValue), capital.currency) : "Not set",
    total: moneyTextOrNotSet(capital.totalValueCents, capital.currency),
    paid: capital.isTreasury ? "Treasury" : capital.isPaidUp ? "Paid up" : "Not paid up",
    effective: dateText(capital.effectiveDate),
  }));
  const columns: DataColumn<CapitalRow>[] = [
    { key: "shareClass", label: "Class" },
    { key: "shares", label: "Shares", numeric: true },
    { key: "par", label: "Par value", numeric: true },
    { key: "total", label: "Total value", numeric: true },
    { key: "paid", label: "Paid up" },
    { key: "effective", label: "Effective" },
  ];
  return (
    <Card title="Share capital" subtitle="Classes and values" className="co-full">
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyText="No share capital recorded" />
    </Card>
  );
}
