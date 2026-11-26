import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { COMPANY_TABS, type CompanyTab } from "./company-tabs";

export interface CompanyTabsProps {
  companyId: string;
  value: CompanyTab;
}

// The client page's tabs. Same markup and classes as the section tabs (subnav, sn-tabs, sn), so on a narrow screen
// they stay on one row and scroll sideways inside their own strip. Each tab is a link to ?tab=.
export function CompanyTabs({ companyId, value }: CompanyTabsProps) {
  return (
    <nav className="subnav" aria-label="Client page sections">
      <div className="sn-tabs">
        {COMPANY_TABS.map((tab) => {
          const on = tab.value === value;
          return (
            <Link
              key={tab.value}
              href={"/companies/" + companyId + "?tab=" + tab.value}
              replace
              scroll={false}
              className={cx("sn", on && "on")}
              aria-current={on ? "page" : undefined}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
