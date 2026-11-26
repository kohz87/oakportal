import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { detachVariantRuleSchema } from "./schemas";
import { proposeCatalogWrite } from "./propose-catalog-write";

// Detaches a rule from a variant by archiving the link (kept so a later attach can revive it). Bumps the variant's version.
export async function detachVariantRule(ctx: Ctx, input: unknown) {
  const { variantId, ruleId } = parseOrThrow(detachVariantRuleSchema, input);
  await requirePermission(ctx, "catalog", "update");
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(ctx, { operation: "variant.detachRule", variantId, ruleId } as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": detach rule from service variant " + variantId);
  }
  await getScopedDb(ctx).$transaction(async (tx) => {
    const link = await tx.serviceVariantDeadlineRule.findFirst({ where: { serviceVariantId: variantId, ruleId, archivedAt: null } });
    if (!link) throw new NotFoundError("This rule is not attached to the service variant.");
    await tx.serviceVariantDeadlineRule.update({ where: { id: link.id }, data: { archivedAt: new Date() } });
    await tx.serviceVariant.update({ where: { id: variantId }, data: { version: { increment: 1 } } });
    await writeAudit(tx, ctx, {
      action: "SERVICE_VARIANT_RULE_DETACHED",
      resource: "catalog",
      resourceId: variantId,
      summary: "Detached a deadline rule from a service variant",
      before: { ruleId },
    });
  });
  return { variantId, ruleId, detached: true as const };
}
