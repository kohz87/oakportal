import { countOpenOccurrences } from "@/server/billing/list/count-open-occurrences";

// The open billing of a company: how many occurrences wait to be billed and their total in cents. Billed, waived and cancelled rows
// are left out, so the tile and the card agree.
export function openBillingSummary(items: readonly { status: string; amountCents: number }[]): { count: number; cents: number } {
  const open = items.filter((item) => item.status === "OPEN");
  return { count: countOpenOccurrences(open), cents: open.reduce((sum, item) => sum + item.amountCents, 0) };
}
