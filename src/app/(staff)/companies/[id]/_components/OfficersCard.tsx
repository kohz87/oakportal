import { Card, DataTable, type DataColumn, type SelectOption } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { AddOfficerButton } from "./AddOfficerButton";
import { dateText } from "@/lib/labels/date-text";
import { EndOfficerButton } from "./EndOfficerButton";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

type OfficerRow = {
  id: string;
  name: string;
  role: string;
  appointed: string;
  isCurrent: boolean;
};

export interface OfficersCardProps {
  companyId: string;
  view: CompanyView;
  contactOptions: SelectOption[];
}

// The officer register. Current officers can be ended; ended ones stay listed.
export function OfficersCard({ companyId, view, contactOptions }: OfficersCardProps) {
  const rows: OfficerRow[] = view.officers.map((officer) => ({
    id: officer.id,
    name: officer.name,
    role: humanizeEnum(officer.role),
    appointed: dateText(officer.appointmentDate) + (officer.isCurrent ? "" : " · ended " + dateText(officer.cessationDate)),
    isCurrent: officer.isCurrent,
  }));
  const columns: DataColumn<OfficerRow>[] = [
    { key: "name", label: "Name", render: (row) => <b>{row.name}</b> },
    { key: "role", label: "Role" },
    { key: "appointed", label: "Appointed" },
  ];
  return (
    <Card
      title="Officers"
      actions={<AddOfficerButton companyId={companyId} contacts={contactOptions} />}
    >
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowActions={(row) => (row.isCurrent ? <EndOfficerButton companyId={companyId} officerId={row.id} name={row.name} /> : null)}
        emptyText="No officers recorded"
      />
    </Card>
  );
}
