import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { draftVariantRuleRows } from "./draft-variant-rule-rows";

// A service with no rule rows at all (one copied in from another system, or one whose rows were never made) can never get a
// deadline: the plan is built from its rule rows. This gives it the rows its variant defines, the way assigning the service would.
// Only an explicit request calls this (the regeneration script, a staff action), never an ordinary reconcile: it can start a
// wave of deadlines. A service that already has any rule row is left alone, so a rule staff switched off stays off. A rule with no
// published version is not attached: it could not calculate and nothing would fill it in later. Returns how many rows it added.
export async function attachMissingServiceRules(ctx: Ctx, clientServiceId: string): Promise<number> {
  const scoped = getScopedDb(ctx);
  if ((await scoped.clientServiceDeadlineRule.count({ where: { clientServiceId } })) > 0) return 0;
  const service = await scoped.clientService.findFirst({ where: { id: clientServiceId, deletedAt: null }, select: { serviceVariantId: true } });
  if (!service) return 0;
  const rows = (await draftVariantRuleRows(scoped, service.serviceVariantId)).filter((row) => row.lastEvaluatedVersionId !== null);
  if (rows.length === 0) return 0;
  return scoped.$transaction(async (tx) => {
    if ((await tx.clientServiceDeadlineRule.count({ where: { clientServiceId } })) > 0) return 0;
    const made = await tx.clientServiceDeadlineRule.createMany({
      data: rows.map((row) => ({ ...row, workspaceId: ctx.workspaceId, clientServiceId, updatedById: ctx.userId })),
      skipDuplicates: true,
    });
    if (made.count > 0) {
      await writeAudit(tx, ctx, {
        action: "SERVICE_RULES_ATTACHED",
        resource: "services",
        resourceId: clientServiceId,
        summary: "Added " + made.count + " deadline rule(s) from the service's variant",
        after: { ruleCount: made.count, ruleIds: rows.map((row) => row.ruleId) },
      });
    }
    return made.count;
  });
}
