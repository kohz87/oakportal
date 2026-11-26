import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { assignServiceVariant } from "../../../src/server/client-services/assign-service-variant";

// Starts a client service through assignServiceVariant, or returns the one the company already has for this variant.
export async function assignSeedService(db: PrismaClient, ctx: Ctx, companyId: string, variantId: string, startDate: string): Promise<string> {
  const scope = { workspaceId: ctx.workspaceId, companyId, serviceVariantId: variantId, deletedAt: null };
  const existing = await db.clientService.findFirst({ where: scope, select: { id: true } });
  if (existing) return existing.id;
  await assignServiceVariant(ctx, { companyId, serviceVariantId: variantId, startDate });
  const created = await db.clientService.findFirstOrThrow({ where: scope, select: { id: true } });
  return created.id;
}
