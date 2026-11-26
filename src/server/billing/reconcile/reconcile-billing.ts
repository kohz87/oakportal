import type { Ctx } from "@/lib/ctx/types";
import { addMonthsToDayKey } from "../schedule/add-months";
import { generateBillingOccurrences, type GenerationCounts } from "../generate/generate-billing-occurrences";
import { reconcileBillingCoverage, type CoverageCounts } from "../coverage/reconcile-billing-coverage";

export type ReconcileBillingResult = { generation: GenerationCounts; coverage: CoverageCounts };

// The nightly reconcile: occurrences for the past year and the next eighteen months, then coverage.
// Used by the billing-reconcile job and safe to run by hand.
export async function reconcileBilling(ctx: Ctx, today: string): Promise<ReconcileBillingResult> {
  const window = { from: addMonthsToDayKey(today, -12), to: addMonthsToDayKey(today, 18) };
  const generation = await generateBillingOccurrences(ctx, window);
  const coverage = await reconcileBillingCoverage(ctx);
  return { generation, coverage };
}
