import { Prisma } from "@/generated/prisma/client";
import type { RuleDefinition } from "./schemas";

// Relational rows for one validated definition. Positions follow array order.
export function parameterRows(definition: RuleDefinition) {
  return definition.parameters.map((parameter, index) => ({
    key: parameter.key,
    label: parameter.label,
    type: parameter.type,
    isRequired: parameter.required,
    defaultValue: Prisma.DbNull,
    validation: parameter.options ? { options: parameter.options } : Prisma.DbNull,
    helpText: parameter.description,
    displayOrder: index,
  }));
}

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
