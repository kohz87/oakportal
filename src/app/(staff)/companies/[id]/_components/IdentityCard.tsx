import { ButtonLink, Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export interface IdentityCardProps {
  companyId: string;
  view: CompanyView;
}

export function IdentityCard({ companyId, view }: IdentityCardProps) {
  const c = view.company;
  return (
    <Card
      title="Identity"
      actions={
        <ButtonLink href={"/companies/" + companyId + "/edit"} size="sm" icon="pen">
          Edit
        </ButtonLink>
      }
    >
      <KeyValue
        pairs={[
          ["UEN", c.uen],
          ["Name", c.name],
          ["Former name", c.formerName ?? "None"],
          ["Name changed on", dateText(c.dateOfNameChange)],
          ["Display alias", c.displayAlias ?? "Not set"],
          ["Entity type", humanizeEnum(c.entityType)],
          ["Status", humanizeEnum(c.status)],
          ["Status date", dateText(c.statusDate)],
          ["Incorporated", dateText(c.incorporationDate)],
          ["Registered", dateText(c.registrationDate)],
          ["Currency", c.homeCurrency ?? "SGD"],
        ]}
      />
    </Card>
  );
}
