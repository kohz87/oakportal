import { Card, DataTable, type DataColumn, type SelectOption } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { AddShareholderButton } from "./AddShareholderButton";
import { PersonNameLink } from "./PersonNameLink";
import { RemoveShareholderButton } from "./RemoveShareholderButton";
import { percentToHundredths } from "@/lib/companies/percent-to-hundredths";
import { sharesText } from "./shares-text";

type HolderRow = {
  id: string;
  name: string;
  contactId: string | null;
  shares: string;
  held: string;
};

export interface ShareholdersCardProps {
  companyId: string;
  view: CompanyView;
  contactOptions: SelectOption[];
}

// The shareholder register. A holding can be removed; the audit entry keeps what was removed. A name opens its contact.
export function ShareholdersCard({ companyId, view, contactOptions }: ShareholdersCardProps) {
  const rows: HolderRow[] = view.shareholders.map((holder) => ({
    id: holder.id,
    name: holder.name,
    contactId: holder.contactId,
    shares: sharesText(holder.numberOfShares),
    held: (holder.percentageHeld ? holder.percentageHeld + "%" : "Not set") + (holder.isCurrent ? "" : " (former)"),
  }));
  const currentTotal = String(
    view.shareholders.filter((holder) => holder.isCurrent).reduce((sum, holder) => sum + percentToHundredths(holder.percentageHeld), 0) / 100,
  );
  const columns: DataColumn<HolderRow>[] = [
    { key: "name", label: "Name", render: (row) => <PersonNameLink name={row.name} contactId={row.contactId} openable={view.openContactIds} /> },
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
