import { ButtonLink, Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { companyVerificationText } from "./company-verification-text";
import { dateText } from "@/lib/labels/date-text";
import { ssicLine } from "@/lib/labels/ssic-line";
import { firstFyeText, type StoredFinancialPeriod } from "./first-fye-text";
import { pickRegisteredAddress } from "./pick-registered-address";

export interface SummaryProfileCardProps {
  companyId: string;
  view: CompanyView;
  periods: readonly StoredFinancialPeriod[];
  className?: string;
}

export function SummaryProfileCard({ companyId, view, periods, className }: SummaryProfileCardProps) {
  const c = view.company;
  const activity = [ssicLine("Primary", c.primarySsicCode, c.primarySsicDescription), ssicLine("Secondary", c.secondarySsicCode, c.secondarySsicDescription)].filter((line) => line !== null);
  return (
    <Card
      title="Company profile"
      className={className}
      subtitle={companyVerificationText(c.status, view.verification).profileSubtitle}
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
          ["First FYE", firstFyeText(c.incorporationDate, c.financialYearEndDay, c.financialYearEndMonth, periods)],
          ["Activity", activity.length === 0 ? "Not set" : activity.map((line) => <div key={line}>{line}</div>)],
        ]}
      />
    </Card>
  );
}
