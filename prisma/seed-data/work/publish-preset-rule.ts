import type { Prisma, PrismaClient } from "../../../src/generated/prisma/client";
import type { DeadlineRulePreset } from "../../../src/lib/deadlines/presets/preset-types";
import { definitionConfigHash } from "../../../src/server/rules/definition-config-hash";
import { milestoneRows } from "../../../src/server/rules/milestone-rows";
import { parameterRows } from "../../../src/server/rules/parameter-rows";
import { ruleDefinitionSchema } from "../../../src/server/rules/schemas";
import { toRuleDefinitionInput } from "../../../src/server/rules/to-rule-definition-input";

// Writes one preset as a rule whose version 1 is already PUBLISHED, with the rows createRule and
// publishRuleVersion would write, then points the rule at it. A rule that already has a current version is left alone.
export async function publishPresetRule(db: PrismaClient, workspaceId: string, preset: DeadlineRulePreset): Promise<string> {
  const definition = ruleDefinitionSchema.parse(toRuleDefinitionInput(preset.definition));
  const configHash = definitionConfigHash(definition);
  const rule = await db.deadlineRule.upsert({
    where: { workspaceId_code: { workspaceId, code: definition.code } },
    create: { workspaceId, code: definition.code, name: definition.name, description: definition.description, isActive: true },
    update: {},
  });
  if (rule.currentVersionId) return rule.id;
  await db.$transaction(async (tx) => {
    const version = await tx.deadlineRuleVersion.create({
      data: {
        workspaceId,
        ruleId: rule.id,
        version: 1,
        state: "PUBLISHED",
        schemaVersion: 1,
        recurrence: definition.recurrence as Prisma.InputJsonValue,
        applicability: definition.applicability as Prisma.InputJsonValue,
        configHash,
        draftRevision: 1,
        publishedAt: new Date(),
      },
      select: { id: true },
    });
    const parameters = parameterRows(definition);
    if (parameters.length > 0) {
      await tx.deadlineRuleParameterDefinition.createMany({ data: parameters.map((row) => ({ ...row, workspaceId, ruleVersionId: version.id })) });
    }
    await tx.deadlineMilestoneTemplate.createMany({
      data: milestoneRows(definition).map((row) => ({ ...row, workspaceId, ruleVersionId: version.id })),
    });
    await tx.deadlineRule.update({ where: { id: rule.id }, data: { currentVersionId: version.id } });
  });
  return rule.id;
}
