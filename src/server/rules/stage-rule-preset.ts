import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findRulePreset } from "@/lib/deadlines/presets/find-rule-preset";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createDraftVersion } from "./create-draft-version";
import { createRule } from "./create-rule";
import { proposeRuleChange } from "./propose-rule-change";
import { stagePresetSchema } from "./schemas";
import { toRuleDefinitionInput } from "./to-rule-definition-input";
import { updateDraftVersion } from "./update-draft-version";
import type { Prisma } from "@/generated/prisma/client";

// Stages a reviewed preset as a draft of the rule with the same code. Creates the rule when it does not exist.
export async function stageRulePreset(ctx: Ctx, input: unknown) {
  const { presetCode } = parseOrThrow(stagePresetSchema, input);
  await requirePermission(ctx, "rules", "update");
  const preset = findRulePreset(presetCode);
  if (!preset) throw new ValidationError("Unknown preset.", { presetCode: [presetCode] });
  if (ctx.actor === "agent") {
    return proposeRuleChange(ctx, "STAGE_PRESET", { presetCode } as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": stage preset " + presetCode);
  }
  const definition = toRuleDefinitionInput(preset.definition);
  const db = getScopedDb(ctx);
  const existing = await db.deadlineRule.findFirst({ where: { code: definition.code } });
  if (!existing) return createRule(ctx, definition);
  if (!(await db.deadlineRuleVersion.findFirst({ where: { ruleId: existing.id, state: "DRAFT" } }))) {
    await createDraftVersion(ctx, { ruleId: existing.id });
  }
  const draft = await db.deadlineRuleVersion.findFirst({ where: { ruleId: existing.id, state: "DRAFT" } });
  if (!draft) throw new ValidationError("Could not open a draft for this preset.");
  return updateDraftVersion(ctx, { ruleId: existing.id, expectedDraftRevision: draft.draftRevision, definition });
}
