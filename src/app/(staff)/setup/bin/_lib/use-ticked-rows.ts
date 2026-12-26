"use client";

import { useMemo, useState } from "react";
import { pruneSelection } from "@/lib/sort/prune-selection";

// The ticks of a list table. They only count for rows on screen: after a search, a sort or another page, the ones no longer shown drop out.
export function useTickedRows<T extends { id: string }>(shown: readonly T[]) {
  const [ticked, setTicked] = useState<string[]>([]);
  const ids = useMemo(() => pruneSelection(ticked, new Set(shown.map((row) => row.id))), [ticked, shown]);
  return {
    ids,
    rows: shown.filter((row) => ids.includes(row.id)),
    toggle: (id: string) => setTicked(ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id]),
    set: setTicked,
    clear: () => setTicked([]),
  };
}
