import { ValidationError } from "@/lib/errors";
import { automationConditionsSchema, type AutomationConditions } from "./automation-conditions-schema";

// Checks the conditions a builder saved. An empty value means always; a rule that needs a value must have one.
export function parseAutomationConditions(raw: unknown): AutomationConditions {
  const parsed = automationConditionsSchema.safeParse(raw ?? {});
  if (!parsed.success) throw new ValidationError("The conditions could not be read. Check them and try again.");
  const cleaned = parsed.data;
  if (!("groups" in cleaned)) return {};
  for (const group of cleaned.groups) {
    for (const rule of group.rules) {
      const needsValue = rule.operator === "equals" || rule.operator === "not_equals" || rule.operator === "contains";
      if (needsValue && (rule.value === undefined || rule.value.trim() === "")) {
        throw new ValidationError("Each condition needs an answer to check against.");
      }
    }
  }
  return cleaned;
}
