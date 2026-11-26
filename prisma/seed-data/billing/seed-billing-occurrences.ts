import type { Ctx } from "../../../src/lib/ctx/types";
import { generateBillingOccurrences } from "../../../src/server/billing/generate/generate-billing-occurrences";
import { listBillingOccurrences } from "../../../src/server/billing/list/list-billing-occurrences";
import { markOccurrencesBilled } from "../../../src/server/billing/mutate/mark-occurrences-billed";
import { waiveOccurrence } from "../../../src/server/billing/mutate/waive-occurrence";
import { BILLED_DATE, BILLED_THROUGH, WAIVE_REASON } from "./billing-seed-data";

// Occurrences for 2025 and 2026 through the real generator, then some of them billed and one waived.
export async function seedBillingOccurrences(ctx: Ctx): Promise<{ generated: number; billed: number; waived: number }> {
  const generated = await generateBillingOccurrences(ctx, { from: "2025-01-01", to: "2026-12-31" });
  const open = await listBillingOccurrences(ctx, { tab: "open" }, { limit: 5000 });
  const dueBeforeCutoff = open.items.filter((item) => item.expectedDate <= BILLED_THROUGH);
  const byCompany = new Map<string, string[]>();
  for (const item of dueBeforeCutoff) {
    const list = byCompany.get(item.companyId) ?? [];
    list.push(item.id);
    byCompany.set(item.companyId, list);
  }
  let billed = 0;
  let invoice = 1;
  for (const ids of byCompany.values()) {
    const result = await markOccurrencesBilled(ctx, {
      ids,
      billedDate: BILLED_DATE,
      externalReference: "INV-SAMPLE-" + String(invoice).padStart(4, "0"),
    });
    billed += result.billed;
    invoice += 1;
  }
  const alreadyWaived = (await listBillingOccurrences(ctx, { tab: "waived" }, { limit: 5000 })).items.some((item) => item.waiverReason === WAIVE_REASON);
  const waiveTarget = open.items.find((item) => item.expectedDate > BILLED_THROUGH);
  let waived = 0;
  if (waiveTarget && !alreadyWaived) {
    await waiveOccurrence(ctx, { id: waiveTarget.id, reason: WAIVE_REASON });
    waived = 1;
  }
  return { generated: generated.created, billed, waived };
}
