import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { COMPANY_TABS, type CompanyTab } from "./company-tabs";

export interface CompanyTabsProps {
  companyId: string;
  value: CompanyTab;
}

// The client page's tabs: the mockup's .tabs row, which wraps onto more lines on a narrow screen instead of scrolling.
// Each tab is a link to ?tab=.
export function CompanyTabs({ companyId, value }: CompanyTabsProps) {
  return (
    <div className="tabs" role="tablist" aria-label="Client page sections">
      {COMPANY_TABS.map((tab) => {
        const on = tab.value === value;
        return (
          <Link
            key={tab.value}
            href={"/companies/" + companyId + "?tab=" + tab.value}
            replace
            scroll={false}
            role="tab"
            className={cx(on && "on")}
            aria-selected={on}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
