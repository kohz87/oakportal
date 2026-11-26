import { Prisma } from "@/generated/prisma/client";
import type { RuleDefinition } from "./schemas";

// Relational parameter rows for one validated definition. Positions follow array order.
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
