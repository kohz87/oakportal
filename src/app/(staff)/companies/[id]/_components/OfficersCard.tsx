import { Card, DataTable, Pill, type DataColumn, type SelectOption } from "@/components/ui";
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
  status: string;
  isCurrent: boolean;
  actions: string;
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
    appointed: dateText(officer.appointmentDate),
    status: officer.isCurrent ? "Current" : "Ended " + dateText(officer.cessationDate),
    isCurrent: officer.isCurrent,
    actions: "",
  }));
  const columns: DataColumn<OfficerRow>[] = [
    { key: "name", label: "Name" },
    { key: "role", label: "Role" },
    { key: "appointed", label: "Appointed" },
    {
      key: "status",
      label: "Status",
      render: (row) => <Pill tone={row.isCurrent ? "green" : "grey"}>{row.status}</Pill>,
    },
    {
      key: "actions",
      label: "",
      render: (row) =>
        row.isCurrent ? (
          <EndOfficerButton companyId={companyId} officerId={row.id} name={row.name} />
        ) : null,
    },
  ];
  return (
    <Card
      title="Officers"
      subtitle="Current and past appointments"
      actions={<AddOfficerButton companyId={companyId} contacts={contactOptions} />}
    >
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyText="No officers recorded" />
    </Card>
  );
}
