"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui";
import { BILLING_STATUS_TABS, BILLING_TAB_LABELS, type BillingStatusTab } from "@/server/billing/billing-constants";

export interface BillingStatusTabsProps {
  tab: BillingStatusTab;
  counts: Record<BillingStatusTab, number>;
  q?: string;
  companyId?: string;
}

// Status tabs with counts. Choosing one keeps the search and company filter.
export function BillingStatusTabs({ tab, counts, q, companyId }: BillingStatusTabsProps) {
  const router = useRouter();
  const items = BILLING_STATUS_TABS.map((value) => ({ value, label: BILLING_TAB_LABELS[value], count: counts[value] }));
  return (
    <SegmentedControl
      label="Billing status"
      items={items}
      value={tab}
      onChange={(next) => {
        const params = new URLSearchParams();
        params.set("tab", next);
        if (q) params.set("q", q);
        if (companyId) params.set("companyId", companyId);
        router.push("/money/billing?" + params.toString());
      }}
    />
  );
}
