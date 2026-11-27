"use client";

import { useContext } from "react";
import { BillingSelectionContext, type BillingSelection } from "./billing-selection-context";

// The billing screen's row selection.
export function useBillingSelection(): BillingSelection {
  return useContext(BillingSelectionContext);
}
