import { ButtonLink, Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { moneyTextOrNotSet } from "./money-text-or-not-set";
import { pickRegisteredAddress } from "./pick-registered-address";

export interface SummaryProfileCardProps {
  companyId: string;
  view: CompanyView;
}

export function SummaryProfileCard({ companyId, view }: SummaryProfileCardProps) {
  const c = view.company;
  return (
    <Card
      title="Company profile"
      subtitle="From BizFile"
      actions={
        <ButtonLink href={"/companies/" + companyId + "/edit"} size="sm">
          Edit
        </ButtonLink>
      }
    >
      <KeyValue
        pairs={[
          ["Registered address", pickRegisteredAddress(view.addresses) ?? "Not set"],
          ["Incorporated", dateText(c.incorporationDate)],
          ["Activity", c.primarySsicDescription ?? "Not set"],
          ["Paid-up capital", moneyTextOrNotSet(c.paidUpCapitalCents, c.paidUpCapitalCurrency)],
        ]}
      />
    </Card>
  );
}
