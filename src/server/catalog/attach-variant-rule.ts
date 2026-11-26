import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { attachVariantRuleSchema } from "./schemas";
import { loadRuleParameters } from "./load-rule-parameters";
import { proposeCatalogWrite } from "./propose-catalog-write";
import { toVariantRuleLinkDto } from "./to-variant-rule-link-dto";
import { validateRuleDefaults } from "./validate-rule-defaults";

// Links a deadline rule to a variant with default parameters. A previously detached link is revived, because (variant, rule) is unique. The variant's version is bumped.
export async function attachVariantRule(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(attachVariantRuleSchema, input);
  await requirePermission(ctx, "catalog", "update");
  await requirePermission(ctx, "rules", "read");
  const parameters = await loadRuleParameters(ctx, data.ruleId);
  validateRuleDefaults(data.ruleId, data.parameterDefaults, parameters);
  if (ctx.actor === "agent") {
    return proposeCatalogWrite(
      ctx,
      { operation: "variant.attachRule", input: data } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": attach rule to service variant " + data.variantId,
    );
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const variant = await tx.serviceVariant.findFirst({ where: { id: data.variantId, deletedAt: null } });
    if (!variant) throw new NotFoundError("Service variant not found.");
    const existing = await tx.serviceVariantDeadlineRule.findFirst({
      where: { serviceVariantId: data.variantId, ruleId: data.ruleId },
    });
    if (existing && !existing.archivedAt) throw new ConflictError("This rule is already attached to the service variant.");
    const values = {
      enabledByDefault: data.enabledByDefault,
      parameterDefaults: data.parameterDefaults as Prisma.InputJsonObject,
      scheduleDefaults: data.scheduleDefaults as Prisma.InputJsonArray,
      displayOrder: data.displayOrder,
      archivedAt: null,
    };
    const link = existing
      ? await tx.serviceVariantDeadlineRule.update({ where: { id: existing.id }, data: values })
      : await tx.serviceVariantDeadlineRule.create({
          data: { ...values, workspaceId: ctx.workspaceId, serviceVariantId: data.variantId, ruleId: data.ruleId },
        });
    await tx.serviceVariant.update({ where: { id: data.variantId }, data: { version: { increment: 1 } } });
    await writeAudit(tx, ctx, {
      action: "SERVICE_VARIANT_RULE_ATTACHED",
      resource: "catalog",
      resourceId: variant.id,
      summary: "Attached a deadline rule to " + variant.name,
      after: { ruleId: data.ruleId, enabledByDefault: data.enabledByDefault },
    });
    return toVariantRuleLinkDto(link);
  });
}
