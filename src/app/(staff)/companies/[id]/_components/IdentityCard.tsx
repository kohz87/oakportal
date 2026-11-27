import { Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export interface IdentityCardProps {
  view: CompanyView;
}

// "Identity" (mockup): the six facts that name the company. Former name and the other registration dates are in the
// Registrations card below.
export function IdentityCard({ view }: IdentityCardProps) {
  const c = view.company;
  return (
    <Card title="Identity">
      <KeyValue
        pairs={[
          ["UEN", c.uen],
          ["Name", c.name],
          ["Entity type", humanizeEnum(c.entityType)],
          ["Status", humanizeEnum(c.status)],
          ["Incorporated", dateText(c.incorporationDate)],
          ["Currency", c.homeCurrency ?? "SGD"],
        ]}
      />
    </Card>
  );
}
