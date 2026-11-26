"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl, type SegmentedItem } from "@/components/ui";

const ITEMS: SegmentedItem[] = [
  { value: "matrix", label: "Matrix" },
  { value: "table", label: "Table" },
  { value: "calendar", label: "Calendar" },
  { value: "workload", label: "Workload" },
];

export interface DeadlineViewSwitchProps {
  value: string;
  // The address for each view, built on the server so the current filters carry over.
  hrefs: Record<string, string>;
}

export function DeadlineViewSwitch({ value, hrefs }: DeadlineViewSwitchProps) {
  const router = useRouter();
  return (
    <SegmentedControl
      items={ITEMS}
      value={value}
      label="Deadline view"
      onChange={(next) => router.push(hrefs[next] ?? "/deadlines", { scroll: false })}
    />
  );
}
