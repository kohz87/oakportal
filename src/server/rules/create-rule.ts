import { writeAudit } from "@/lib/audit/write-audit";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import type { Prisma } from "@/generated/prisma/client";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRuleView } from "./build-rule-view";
import { definitionConfigHash } from "./definition-config-hash";
import { proposeRuleChange } from "./propose-rule-change";
import { ruleDefinitionSchema } from "./schemas";
import { writeVersionChildren } from "./write-version-children";

// Creates a rule with its first version as a DRAFT (version 0). The draft is published separately.
export async function createRule(ctx: Ctx, input: unknown) {
  const definition = parseOrThrow(ruleDefinitionSchema, input);
  await requirePermission(ctx, "rules", "create");
  if (ctx.actor === "agent") {
    return proposeRuleChange(ctx, "CREATE_RULE", toInputJsonObject(definition), "Drafted by " + (ctx.actorName ?? "agent") + ": new deadline rule " + definition.code);
  }
  const configHash = definitionConfigHash(definition);
  const db = getScopedDb(ctx);
  return db.$transaction(async (tx) => {
    const duplicate = await tx.deadlineRule.findFirst({ where: { code: definition.code } });
    if (duplicate) throw new ConflictError("A deadline rule with this code already exists.");
    const rule = await tx.deadlineRule.create({
      data: {
        workspaceId: ctx.workspaceId,
        code: definition.code,
        name: definition.name,
        description: definition.description,
        isActive: true,
        createdById: ctx.userId,
        updatedById: ctx.userId,
      },
    });
    const draft = await tx.deadlineRuleVersion.create({
      data: {
        workspaceId: ctx.workspaceId,
        ruleId: rule.id,
        version: 0,
        state: "DRAFT",
        schemaVersion: 1,
        recurrence: definition.recurrence as Prisma.InputJsonValue,
        applicability: definition.applicability as Prisma.InputJsonValue,
        configHash,
        draftRevision: 1,
        createdById: ctx.userId,
      },
    });
    await writeVersionChildren(tx, ctx.workspaceId, draft.id, definition);
    await writeAudit(tx, ctx, {
      action: "RULE_CREATED",
      resource: "rules",
      resourceId: rule.id,
      summary: "Created deadline rule " + rule.code + " (draft)",
      after: { code: rule.code, name: rule.name, configHash },
    });
    return buildRuleView(tx, rule.id);
  });
}
