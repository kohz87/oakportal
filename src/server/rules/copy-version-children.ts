import { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Copies the parameters and milestones of one version onto another (used to start a draft from the current version).
export async function copyVersionChildren(db: ScopedTx, workspaceId: string, fromVersionId: string, toVersionId: string): Promise<void> {
  const parameters = await db.deadlineRuleParameterDefinition.findMany({ where: { ruleVersionId: fromVersionId }, orderBy: { displayOrder: "asc" } });
  const milestones = await db.deadlineMilestoneTemplate.findMany({ where: { ruleVersionId: fromVersionId }, orderBy: { displayOrder: "asc" } });
  if (parameters.length > 0) {
    await db.deadlineRuleParameterDefinition.createMany({
      data: parameters.map((p) => ({
        workspaceId,
        ruleVersionId: toVersionId,
        key: p.key,
        label: p.label,
        type: p.type,
        isRequired: p.isRequired,
        defaultValue: p.defaultValue ?? Prisma.DbNull,
        validation: p.validation ?? Prisma.DbNull,
        helpText: p.helpText,
        displayOrder: p.displayOrder,
      })),
    });
  }
  if (milestones.length > 0) {
    await db.deadlineMilestoneTemplate.createMany({
      data: milestones.map((m) => ({
        workspaceId,
        ruleVersionId: toVersionId,
        milestoneKey: m.milestoneKey,
        name: m.name,
        description: m.description,
        type: m.type,
        generationMode: m.generationMode,
        dateExpression: m.dateExpression as Prisma.InputJsonValue,
        businessDayAdjustment: m.businessDayAdjustment,
        displayOrder: m.displayOrder,
        isActive: m.isActive,
      })),
    });
  }
}
