import type { FeeLineRow } from "@/server/billing/fee-lines/list-fee-lines";

// A fee line as the company billing tab shows it. isIncluded is read alongside the list row.
export type FeeLineListRow = FeeLineRow & { isIncluded: boolean };
