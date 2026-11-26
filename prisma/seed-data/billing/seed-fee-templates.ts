import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { createFeeTemplate } from "../../../src/server/billing/fee-templates/create-fee-template";
import { FEE_TEMPLATE_SEEDS } from "./billing-seed-data";

// Default fees on each seeded variant. A template already on the variant with the same description is left alone.
export async function seedFeeTemplates(db: PrismaClient, workspaceId: string, ctx: Ctx): Promise<number> {
  let created = 0;
  for (const seed of FEE_TEMPLATE_SEEDS) {
    const variant = await db.serviceVariant.findFirst({ where: { workspaceId, code: seed.variant }, select: { id: true } });
    if (!variant) throw new Error("Seed bug: variant " + seed.variant + " is missing; seed the catalog first");
    const existing = await db.serviceVariantFeeTemplate.findFirst({
      where: { workspaceId, variantId: variant.id, description: seed.description },
      select: { id: true },
    });
    if (existing) continue;
    await createFeeTemplate(ctx, {
      variantId: variant.id,
      description: seed.description,
      defaultAmount: seed.defaultAmount,
      billingFrequency: seed.billingFrequency,
      billingTiming: seed.billingTiming,
      postpaidTrigger: seed.postpaidTrigger ?? null,
      currency: "SGD",
      displayOrder: 0,
    });
    created += 1;
  }
  return created;
}
