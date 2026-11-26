import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { buildRuleView } from "./build-rule-view";
import { proposeRuleChange } from "./propose-rule-change";
import { publishRuleSchema } from "./schemas";
import type { Prisma } from "@/generated/prisma/client";

// Publishes the open draft: it becomes the next version number and the rule's single current version.
// The draft row turns PUBLISHED and is never edited again; later changes start a new draft.
export async function publishRuleVersion(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(publishRuleSchema, input);
  await requirePermission(ctx, "rules", "approve");
  if (ctx.actor === "agent") {
    return proposeRuleChange(ctx, "PUBLISH_RULE", data as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": publish rule " + data.ruleId);
  }
  const view = await getScopedDb(ctx).$transaction(async (tx) => {
    const rule = await tx.deadlineRule.findFirst({ where: { id: data.ruleId } });
    if (!rule) throw new ConflictError("Deadline rule not found.");
    if (!rule.isActive || rule.archivedAt) throw new ConflictError("An archived rule cannot be published.");
    const draft = await tx.deadlineRuleVersion.findFirst({ where: { ruleId: rule.id, state: "DRAFT" } });
    if (!draft) throw new ConflictError("This rule has no draft to publish.");
    if (draft.draftRevision !== data.expectedDraftRevision) {
      throw new ConflictError("The draft changed since you reviewed it. Reload and review it again.");
    }
    const highest = await tx.deadlineRuleVersion.aggregate({ where: { ruleId: rule.id }, _max: { version: true } });
    const version = (highest._max.version ?? 0) + 1;
    const promoted = await tx.deadlineRuleVersion.updateMany({
      where: { id: draft.id, state: "DRAFT", draftRevision: data.expectedDraftRevision },
      data: { state: "PUBLISHED", version, publishedAt: new Date(), publishedById: ctx.userId },
    });
    if (promoted.count !== 1) throw new ConflictError("The draft was published or changed by someone else.");
    const pointed = await tx.deadlineRule.updateMany({
      where: { id: rule.id, currentVersionId: rule.currentVersionId },
      data: { currentVersionId: draft.id, updatedById: ctx.userId },
    });
    if (pointed.count !== 1) throw new ConflictError("The current version changed while publishing. Reload and try again.");
    await writeAudit(tx, ctx, {
      action: "RULE_VERSION_PUBLISHED",
      resource: "rules",
      resourceId: rule.id,
      summary: "Published " + rule.code + " version " + version,
      before: { currentVersionId: rule.currentVersionId },
      after: { currentVersionId: draft.id, version, configHash: draft.configHash },
    });
    return buildRuleView(tx, rule.id);
  });
  // The new version may date existing deadlines differently.
  await triggerDeadlineReconcile(ctx.workspaceId, { ruleId: data.ruleId });
  return view;
}
