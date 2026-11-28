"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui";
import { BILLING_STATUS_TABS, BILLING_TAB_LABELS, type BillingStatusTab } from "@/server/billing/billing-constants";
import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { billingParams } from "../_lib/billing-href";

export interface BillingStatusTabsProps {
  tab: BillingStatusTab;
  counts: Record<BillingStatusTab, number>;
  filter: OccurrenceFilter;
}

// Status tabs with counts. Choosing one keeps the search, company, family and date filters.
export function BillingStatusTabs({ tab, counts, filter }: BillingStatusTabsProps) {
  const router = useRouter();
  const items = BILLING_STATUS_TABS.map((value) => ({ value, label: BILLING_TAB_LABELS[value], count: counts[value] }));
  return (
    <SegmentedControl
      label="Billing status"
      compact
      items={items}
      value={tab}
      onChange={(next) => router.push("/money/billing?" + billingParams({ ...filter, tab: next as BillingStatusTab }).toString())}
    />
  );
}
