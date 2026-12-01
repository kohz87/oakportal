"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { BillingSelectionContext } from "../_lib/billing-selection-context";

// Holds the ticked rows for the whole billing screen (head button and table).
export function BillingSelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = useCallback((id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }, []);
  const setAll = useCallback((ids: string[]) => setSelected(ids), []);
  const clear = useCallback(() => setSelected([]), []);
  const value = useMemo(() => ({ selected, toggle, setAll, clear }), [selected, toggle, setAll, clear]);
  return <BillingSelectionContext.Provider value={value}>{children}</BillingSelectionContext.Provider>;
}
