"use client";

import { useRouter } from "next/navigation";
import { SelectInput } from "@/components/ui/SelectInput";
import { historyHref } from "./history-href";
import type { HistoryView } from "./history-types";

export interface CompareWithProps {
  baseHref: string;
  view: HistoryView;
  /** Newest first. */
  numbers: readonly number[];
  current: number;
}

// "Version 2 compared with [version 3 (current)]": choosing another version opens that comparison.
export function CompareWith({ baseHref, view, numbers, current }: CompareWithProps) {
  const router = useRouter();
  return (
    <SelectInput
      className="hist-with"
      aria-label="Compare with"
      value={String(view.compared)}
      options={numbers.map((number) => ({ value: String(number), label: "version " + number + (number === current ? " (current)" : "") }))}
      onChange={(event) => router.replace(historyHref(baseHref, { ...view, compared: Number(event.target.value), show: "compare" }), { scroll: false })}
    />
  );
}
