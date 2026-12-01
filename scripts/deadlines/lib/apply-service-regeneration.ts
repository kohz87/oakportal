import type { Ctx } from "../../../src/lib/ctx/types";
import { reconcileServiceDeadlines } from "../../../src/server/client-services/reconcile-service-deadlines";
import { describeServiceRegeneration } from "./describe-service-regeneration";
import type { ServiceRegenerationEntry } from "./regenerate-report-types";

// Runs the reconcile for one service (its own transaction, rule rows attached if it has none) and reports what it did, with the
// reason codes the dry run gives for the state the service was in before. The ctx needs the reconcile grants and services:update.
export async function applyServiceRegeneration(ctx: Ctx, clientServiceId: string, serviceVariantId: string): Promise<ServiceRegenerationEntry> {
  const before = await describeServiceRegeneration(ctx, clientServiceId, serviceVariantId);
  const result = await reconcileServiceDeadlines(ctx, { clientServiceId, attachMissingRules: true });
  return { ...before, rulesAttached: result.rulesAttached, created: result.created, linked: result.linked, redated: result.redated, cancelled: result.cancelled, kept: result.kept };
}
