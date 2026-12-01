import type { BillingStatusTab } from "@/server/billing/billing-constants";

// The status tabs in two groups: what happened to a row (Open, Billed, Waived, Cancelled, All) and, for Open rows only, when it is due.
export const BILLING_MAIN_TABS = ["open", "billed", "waived", "cancelled", "all"] as const satisfies readonly BillingStatusTab[];
export const BILLING_TIMING_TABS = ["upcoming", "due", "overdue"] as const satisfies readonly BillingStatusTab[];
