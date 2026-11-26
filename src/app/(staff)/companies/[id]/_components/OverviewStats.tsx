import { Stat, StatRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { moneyText } from "./money-text";

export interface OverviewStatsProps {
  companyId: string;
  view: CompanyView;
}

// Four counts across the top of the overview. Each one opens the tab that holds its detail.
export function OverviewStats({ companyId, view }: OverviewStatsProps) {
  const base = "/companies/" + companyId + "?tab=";
  const officers = view.officers.filter((officer) => officer.isCurrent).length;
  const shareholders = view.shareholders.filter((holder) => holder.isCurrent).length;
  return (
    <StatRow min={200}>
      <Stat label="Current officers" value={officers} sub="Company profile" href={base + "profile"} />
      <Stat label="Shareholders" value={shareholders} sub="Company profile" href={base + "profile"} />
      <Stat label="Linked contacts" value={view.contactCount} sub="Contact details" href={base + "contacts"} />
      <Stat
        label="Paid-up capital"
        value={moneyText(view.company.paidUpCapitalCents, view.company.paidUpCapitalCurrency)}
        sub="Company profile"
        href={base + "profile"}
      />
    </StatRow>
  );
}
