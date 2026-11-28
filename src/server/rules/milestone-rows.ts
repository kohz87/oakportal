import { toInputJson } from "@/lib/db/to-input-json";
import type { RuleDefinition } from "./schemas";

// Relational milestone rows for one validated definition.
export function milestoneRows(definition: RuleDefinition) {
  return definition.milestones.map((milestone) => ({
    milestoneKey: milestone.key,
    name: milestone.name,
    description: milestone.description,
    type: milestone.type,
    generationMode: milestone.generationMode,
    dateExpression: toInputJson(milestone.expression),
    businessDayAdjustment: milestone.businessDayAdjustment,
    displayOrder: milestone.displayOrder,
    isActive: milestone.isActive,
  }));
}
