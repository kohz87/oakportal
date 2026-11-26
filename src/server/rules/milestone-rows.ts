import { Prisma } from "@/generated/prisma/client";
import type { RuleDefinition } from "./schemas";

// Relational milestone rows for one validated definition.
export function milestoneRows(definition: RuleDefinition) {
  return definition.milestones.map((milestone) => ({
    milestoneKey: milestone.key,
    name: milestone.name,
    description: milestone.description,
    type: milestone.type,
    generationMode: milestone.generationMode,
    dateExpression: milestone.expression as unknown as Prisma.InputJsonValue,
    businessDayAdjustment: milestone.businessDayAdjustment,
    displayOrder: milestone.displayOrder,
    isActive: milestone.isActive,
  }));
}
