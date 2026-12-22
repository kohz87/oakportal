import { z } from "zod";

// The stored "Only if" conditions, in the shape evaluateAutomationConditions reads: {} (always) or groups of rules joined by and/or,
// the groups by or. A rule names an answer ("answer.<question key>") or, for a new company, one of its facts. Only the five operators the
// runner checks are allowed.
const operatorSchema = z.enum(["equals", "not_equals", "contains", "is_empty", "not_empty"]);

export const automationRuleSchema = z
  .object({
    fieldKey: z.string().regex(/^(answer\.[^\s]+|company\.(entityType|status|riskRating))$/, "A condition must name a question.").max(200),
    operator: operatorSchema,
    value: z.string().max(2000).optional(),
  })
  .strict();

export const automationGroupSchema = z
  .object({
    logic: z.enum(["and", "or"]),
    rules: z.array(automationRuleSchema).min(1, "A group needs at least one condition.").max(20),
  })
  .strict();

export const automationConditionsSchema = z.union([
  z.object({}).strict(),
  z.object({ groups: z.array(automationGroupSchema).min(1).max(10) }).strict(),
]);

export type AutomationRule = z.infer<typeof automationRuleSchema>;
export type AutomationGroup = z.infer<typeof automationGroupSchema>;
export type AutomationConditions = z.infer<typeof automationConditionsSchema>;
