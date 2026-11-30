import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { type FeeTemplateRow, listFeeTemplates } from "@/server/billing/fee-templates/list-fee-templates";
import { hashJson } from "./hash-json";

export interface AgentVariantView {
  variant: { id: string; name: string; version: number; familyName: string };
  fees: FeeTemplateRow[];
  // Fingerprint of the default fee lines the agent saw. The applier reads it again, so fees edited after the proposal refuse it.
  feeDigest: string;
}

// The variant an agent proposes a service for: the variant and its family must both be live and active. Its fee lines are read
// here, with a fingerprint of them, so the proposal records what the agent saw.
export async function describeVariantForAgent(ctx: Ctx, variantId: string): Promise<AgentVariantView> {
  const scoped = getScopedDb(ctx);
  const variant = await scoped.serviceVariant.findFirst({
    where: { id: variantId, deletedAt: null, isActive: true },
    select: { id: true, name: true, version: true, familyId: true },
  });
  const family = variant
    ? await scoped.serviceFamily.findFirst({ where: { id: variant.familyId, deletedAt: null, isActive: true }, select: { name: true } })
    : null;
  if (!variant || !family) throw new NotFoundError("Service variant not found or not active.");
  const fees = await listFeeTemplates(ctx, variant.id);
  return {
    variant: { id: variant.id, name: variant.name, version: variant.version, familyName: family.name },
    fees,
    feeDigest: hashJson(
      fees.map((fee) => ({
        description: fee.description,
        defaultAmount: fee.defaultAmount,
        currency: fee.currency,
        frequency: fee.billingFrequency,
        customFrequencyLabel: fee.customFrequencyLabel,
        timing: fee.billingTiming,
        postpaidTrigger: fee.postpaidTrigger,
        tieredPricing: fee.tieredPricing,
      })),
    ),
  };
}
