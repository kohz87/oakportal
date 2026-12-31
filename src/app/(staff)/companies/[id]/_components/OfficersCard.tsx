import { Card, DataTable, type DataColumn, type SelectOption } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { AddOfficerButton } from "./AddOfficerButton";
import { officerTermText } from "@/lib/companies/officer-term-text";
import { sgToday } from "@/lib/deadlines/sg-today";
import { EndOfficerButton } from "./EndOfficerButton";
import { PersonNameLink } from "./PersonNameLink";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

type OfficerRow = {
  id: string;
  name: string;
  contactId: string | null;
  role: string;
  appointed: string;
  canEnd: boolean;
  leavesLater: boolean;
};

export interface OfficersCardProps {
  companyId: string;
  view: CompanyView;
  contactOptions: SelectOption[];
}

// The officer register, with a day of starting or leaving that is still to come. Those in office or still to start can be ended; ended ones stay listed. A name opens its contact.
export function OfficersCard({ companyId, view, contactOptions }: OfficersCardProps) {
  const today = sgToday();
  const rows: OfficerRow[] = view.officers.map((officer) => ({
    id: officer.id,
    name: officer.name,
    contactId: officer.contactId,
    role: humanizeEnum(officer.role),
    appointed: officerTermText(officer, today),
    canEnd: officer.isCurrent || (officer.appointmentDate !== null && new Date(officer.appointmentDate) > today),
    leavesLater: officer.cessationDate !== null && new Date(officer.cessationDate) > today,
  }));
  const columns: DataColumn<OfficerRow>[] = [
    { key: "name", label: "Name", render: (row) => <PersonNameLink name={row.name} contactId={row.contactId} openable={view.openContactIds} /> },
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
        rowActions={(row) => (row.canEnd ? <EndOfficerButton companyId={companyId} officerId={row.id} name={row.name} leavesLater={row.leavesLater} /> : null)}
        emptyText="No officers recorded"
      />
    </Card>
  );
}
