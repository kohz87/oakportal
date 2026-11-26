import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRuleView } from "./build-rule-view";
import { copyVersionChildren } from "./copy-version-children";
import { ruleIdSchema } from "./schemas";
import { proposeRuleChange } from "./propose-rule-change";
import type { Prisma } from "@/generated/prisma/client";

// Opens a draft by copying the current published version. A rule has at most one open draft.
export async function createDraftVersion(ctx: Ctx, input: unknown) {
  const { ruleId } = parseOrThrow(ruleIdSchema, input);
  await requirePermission(ctx, "rules", "update");
  if (ctx.actor === "agent") {
    return proposeRuleChange(ctx, "CREATE_DRAFT", { ruleId } as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": new draft for rule " + ruleId);
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const rule = await tx.deadlineRule.findFirst({ where: { id: ruleId } });
    if (!rule) throw new ConflictError("Deadline rule not found.");
    if (!rule.currentVersionId) throw new ConflictError("Publish a version before starting a draft.");
    const open = await tx.deadlineRuleVersion.findFirst({ where: { ruleId, state: "DRAFT" } });
    if (open) throw new ConflictError("This rule already has an open draft.");
    const current = await tx.deadlineRuleVersion.findFirst({ where: { id: rule.currentVersionId } });
    if (!current) throw new ConflictError("The current version of this rule is missing.");
    const draft = await tx.deadlineRuleVersion.create({
      data: {
        workspaceId: ctx.workspaceId,
        ruleId,
        version: 0,
        state: "DRAFT",
        schemaVersion: current.schemaVersion,
        recurrence: current.recurrence as Prisma.InputJsonValue,
        applicability: current.applicability as Prisma.InputJsonValue,
        configHash: current.configHash,
        draftRevision: 1,
        createdById: ctx.userId,
      },
    });
    await copyVersionChildren(tx, ctx.workspaceId, current.id, draft.id);
    await writeAudit(tx, ctx, {
      action: "RULE_DRAFT_CREATED",
      resource: "rules",
      resourceId: ruleId,
      summary: "Started a draft of " + rule.code + " from version " + current.version,
      after: { draftId: draft.id, fromVersion: current.version },
    });
    return buildRuleView(tx, ruleId);
  });
}
