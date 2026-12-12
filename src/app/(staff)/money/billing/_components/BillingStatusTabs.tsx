"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui";
import { BILLING_TAB_LABELS, type BillingStatusTab } from "@/server/billing/billing-constants";
import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { billingParams } from "../_lib/billing-href";
import { BILLING_MAIN_TABS, BILLING_TIMING_TABS } from "../_lib/billing-tab-groups";

export interface BillingStatusTabsProps {
  tab: BillingStatusTab;
  counts: Record<BillingStatusTab, number>;
  filter: OccurrenceFilter;
}

// Status tabs with counts, in two groups: the outcome of a row, and (for open rows) how soon it is due. On a phone the five outcome tabs share the line. Choosing one keeps the search, company, family and date filters.
export function BillingStatusTabs({ tab, counts, filter }: BillingStatusTabsProps) {
  const router = useRouter();
  const go = (next: string) => router.push("/money/billing?" + billingParams({ ...filter, tab: next as BillingStatusTab }).toString());
  const item = (value: BillingStatusTab) => ({ value, label: BILLING_TAB_LABELS[value], count: counts[value] });
  const timing = (BILLING_TIMING_TABS as readonly string[]).includes(tab);
  return (
    <div className="tools-l">
      <SegmentedControl label="Billing status" thirds items={BILLING_MAIN_TABS.map(item)} value={timing ? "open" : tab} onChange={go} />
      <SegmentedControl label="Open lines by timing" compact items={BILLING_TIMING_TABS.map(item)} value={timing ? tab : ""} onChange={go} />
    </div>
  );
}
