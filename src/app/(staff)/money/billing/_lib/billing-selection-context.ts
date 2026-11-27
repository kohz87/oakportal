"use client";

import { createContext } from "react";

export interface BillingSelection {
  selected: string[];
  toggle: (id: string) => void;
  clear: () => void;
}

// The ticked occurrence ids, shared by the table's checkboxes and the head's "Mark as billed" button.
export const BillingSelectionContext = createContext<BillingSelection>({ selected: [], toggle: () => {}, clear: () => {} });
