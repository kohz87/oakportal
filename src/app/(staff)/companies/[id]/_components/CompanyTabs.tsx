"use client";

import Link from "next/link";
import { PriorityNav } from "@/components/shell/PriorityNav";
import { cx } from "@/components/ui/cx";
import { COMPANY_TABS, type CompanyTab } from "./company-tabs";

export interface CompanyTabsProps {
  companyId: string;
  value: CompanyTab;
}

// The client page's tabs: the mockup's .tabs row on one line. Tabs that do not fit collapse into a More menu and the open
// tab always stays visible. Each tab is a link to ?tab=.
export function CompanyTabs({ companyId, value }: CompanyTabsProps) {
  return (
    <PriorityNav
      className="tabs"
      role="tablist"
      aria-label="Client page sections"
      items={COMPANY_TABS.map((tab) => {
        const on = tab.value === value;
        return {
          key: tab.value,
          active: on,
          render: (inMenu: boolean) => (
            <Link
              href={"/companies/" + companyId + "?tab=" + tab.value}
              replace
              scroll={false}
              role={inMenu ? "menuitem" : "tab"}
              data-text={inMenu ? undefined : tab.label}
              className={cx(on && !inMenu && "on")}
              aria-selected={inMenu ? undefined : on}
            >
              {tab.label}
            </Link>
          ),
        };
      })}
    />
  );
}
