import { writeAudit } from "@/lib/audit/write-audit";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRuleView } from "./build-rule-view";
import { definitionConfigHash } from "./definition-config-hash";
import { proposeRuleChange } from "./propose-rule-change";
import { updateDraftSchema } from "./schemas";
import { writeVersionChildren } from "./write-version-children";
import type { Prisma } from "@/generated/prisma/client";

// Replaces the open draft's definition. The expected draft revision is compared and bumped in one update,
// so two editors cannot overwrite each other. Published versions are never touched here.
export async function updateDraftVersion(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(updateDraftSchema, input);
  await requirePermission(ctx, "rules", "update");
  const { definition } = data;
  if (ctx.actor === "agent") {
    return proposeRuleChange(ctx, "UPDATE_DRAFT", toInputJsonObject(data), "Drafted by " + (ctx.actorName ?? "agent") + ": changes to " + definition.code);
  }
  const configHash = definitionConfigHash(definition);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const rule = await tx.deadlineRule.findFirst({ where: { id: data.ruleId } });
    if (!rule) throw new ConflictError("Deadline rule not found.");
    if (definition.code !== rule.code) throw new ValidationError("The rule code cannot change once created.", { code: ["Code is fixed"] });
    const draft = await tx.deadlineRuleVersion.findFirst({ where: { ruleId: data.ruleId, state: "DRAFT" } });
    if (!draft) throw new ConflictError("This rule has no draft. Start a draft first.");
    const claimed = await tx.deadlineRuleVersion.updateMany({
      where: { id: draft.id, state: "DRAFT", draftRevision: data.expectedDraftRevision },
      data: {
        recurrence: definition.recurrence as Prisma.InputJsonValue,
        applicability: definition.applicability as Prisma.InputJsonValue,
        configHash,
        draftRevision: data.expectedDraftRevision + 1,
      },
    });
    if (claimed.count !== 1) throw new ConflictError("The draft changed since you opened it. Reload it and try again.");
    await writeVersionChildren(tx, ctx.workspaceId, draft.id, definition);
    await tx.deadlineRule.update({
      where: { id: rule.id },
      data: { name: definition.name, description: definition.description, updatedById: ctx.userId },
    });
    await writeAudit(tx, ctx, {
      action: "RULE_DRAFT_UPDATED",
      resource: "rules",
      resourceId: rule.id,
      summary: "Updated the draft of " + rule.code,
      before: { configHash: draft.configHash, draftRevision: draft.draftRevision },
      after: { configHash, draftRevision: data.expectedDraftRevision + 1 },
    });
    return buildRuleView(tx, rule.id);
  });
}
