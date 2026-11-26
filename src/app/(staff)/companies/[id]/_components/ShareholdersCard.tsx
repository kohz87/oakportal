import { Card, DataTable, Pill, type DataColumn, type SelectOption } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { AddShareholderButton } from "./AddShareholderButton";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { RemoveShareholderButton } from "./RemoveShareholderButton";
import { sharesText } from "./shares-text";

type HolderRow = {
  id: string;
  name: string;
  holderType: string;
  shares: string;
  held: string;
  status: string;
  isCurrent: boolean;
  actions: string;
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
    holderType: humanizeEnum(holder.shareholderType) + (holder.isNominee ? ", nominee" : ""),
    shares: sharesText(holder.numberOfShares),
    held: holder.percentageHeld ? holder.percentageHeld + "%" : "Not set",
    status: holder.isCurrent ? "Current" : "Former",
    isCurrent: holder.isCurrent,
    actions: "",
  }));
  const columns: DataColumn<HolderRow>[] = [
    { key: "name", label: "Name" },
    { key: "holderType", label: "Type" },
    { key: "shares", label: "Shares", numeric: true },
    { key: "held", label: "Held", numeric: true },
    {
      key: "status",
      label: "Status",
      render: (row) => <Pill tone={row.isCurrent ? "green" : "grey"}>{row.status}</Pill>,
    },
    {
      key: "actions",
      label: "",
      render: (row) => <RemoveShareholderButton companyId={companyId} shareholderId={row.id} name={row.name} />,
    },
  ];
  return (
    <Card
      title="Shareholders"
      subtitle="Who holds shares, and how many"
      actions={<AddShareholderButton companyId={companyId} contacts={contactOptions} />}
    >
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyText="No shareholders recorded" />
    </Card>
  );
}
