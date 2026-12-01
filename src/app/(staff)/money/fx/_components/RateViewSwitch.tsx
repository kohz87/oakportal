"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl } from "@/components/ui";
import type { RateFilters } from "../_lib/parse-rate-filters";
import { rateFiltersHref } from "../_lib/rate-filters-href";

export interface RateViewSwitchProps {
  filters: RateFilters;
  allCount: number;
  latestCount: number;
}

// Switches between every rate and the newest rate of each currency. The search and filters stay.
export function RateViewSwitch({ filters, allCount, latestCount }: RateViewSwitchProps) {
  const router = useRouter();
  return (
    <SegmentedControl
      label="Which rates to show"
      compact
      items={[
        { value: "all", label: "All rates", count: allCount },
        { value: "latest", label: "Latest per currency", count: latestCount },
      ]}
      value={filters.view}
      onChange={(next) => router.push(rateFiltersHref({ ...filters, view: next === "latest" ? "latest" : "all" }))}
    />
  );
}
