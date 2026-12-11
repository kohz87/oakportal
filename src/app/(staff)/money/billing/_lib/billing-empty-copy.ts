import { BILLING_DUE_WINDOW_DAYS, type BillingStatusTab } from "@/server/billing/billing-constants";

// The words for a billing tab with no lines (per tab; the fee-line hint only when there is no billing at all).
// Used when nothing is searched or filtered. counts is the number of lines on each tab, so a tab with no billing at all anywhere says so.
export function billingEmptyCopy(tab: BillingStatusTab, counts: Record<BillingStatusTab, number>): { title: string; hint: string } {
  const D = BILLING_DUE_WINDOW_DAYS;
  if (counts.all === 0 || tab === "all") {
    return { title: "No billing to show", hint: "Billing comes from the fee lines on client services. If you have some, try another tab or the company selector." };
  }
  const copy: Record<Exclude<BillingStatusTab, "all">, { title: string; hint: string }> = {
    open: { title: "No open lines", hint: "Billed, waived and cancelled lines are on their own tabs." },
    upcoming: { title: `Nothing expected later than ${D} days from now`, hint: `Open lines show here when their expected date is more than ${D} days away.` },
    due: { title: `Nothing due in the next ${D} days`, hint: `Open lines show here when their expected date is today or within the next ${D} days.` },
    overdue: { title: "Nothing overdue", hint: "Open lines show here once their expected date has passed." },
    billed: { title: "No billed lines", hint: "Lines show here once they are marked as billed." },
    waived: { title: "No waived lines", hint: "Lines show here once they are waived." },
    cancelled: { title: "No cancelled lines", hint: "Lines are cancelled, for example, when a service ends or a fee line is removed." },
  };
  return copy[tab];
}
