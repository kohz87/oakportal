import { Card, DataTable, type DataColumn, type SelectOption } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { AddShareholderButton } from "./AddShareholderButton";
import { RemoveShareholderButton } from "./RemoveShareholderButton";
import { percentToHundredths } from "@/lib/companies/percent-to-hundredths";
import { sharesText } from "./shares-text";

type HolderRow = {
  id: string;
  name: string;
  shares: string;
  held: string;
};

export interface ShareholdersCardProps {
  companyId: string;
  view: CompanyView;
  contactOptions: SelectOption[];
}

// The shareholder register. A holding can be removed; the audit entry keeps what was removed.
export function ShareholdersCard({ companyId, view, contactOptions }: ShareholdersCardProps) {
  const rows: HolderRow[] = view.shareholders.map((holder) => ({
    id: holder.id,
    name: holder.name,
    shares: sharesText(holder.numberOfShares),
    held: (holder.percentageHeld ? holder.percentageHeld + "%" : "Not set") + (holder.isCurrent ? "" : " (former)"),
  }));
  const currentTotal = String(
    view.shareholders.filter((holder) => holder.isCurrent).reduce((sum, holder) => sum + percentToHundredths(holder.percentageHeld), 0) / 100,
  );
  const columns: DataColumn<HolderRow>[] = [
    { key: "name", label: "Name", render: (row) => <b>{row.name}</b> },
    { key: "shares", label: "Shares", numeric: true },
    { key: "held", label: "Held", numeric: true },
  ];
  return (
    <Card
      title="Shareholders"
      actions={<AddShareholderButton companyId={companyId} contacts={contactOptions} currentTotal={currentTotal} />}
    >
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowActions={(row) => <RemoveShareholderButton companyId={companyId} shareholderId={row.id} name={row.name} />}
        emptyText="No shareholders recorded"
      />
    </Card>
  );
}
