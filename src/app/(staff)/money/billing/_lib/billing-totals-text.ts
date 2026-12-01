import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { OccurrenceDto } from "@/server/billing/billing-types";

// The total of the amounts in some billing rows as money text, one figure per currency ("S$1,200.00 · USD 300.00"). Waived and cancelled rows are not money
// owed, so they are left out. No rows that count give "—".
export function billingTotalsText(rows: readonly OccurrenceDto[]): string {
  const byCurrency = new Map<string, number>();
  for (const row of rows) {
    if (row.status === "WAIVED" || row.status === "CANCELLED") continue;
    byCurrency.set(row.currency, (byCurrency.get(row.currency) ?? 0) + row.amountCents);
  }
  if (byCurrency.size === 0) return "—";
  return [...byCurrency].map(([currency, cents]) => formatMoneyCents(cents, currency)).join(" · ");
}
