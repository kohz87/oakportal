import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toAnswerFields } from "@/server/forms/to-answer-fields";
import type { AutomationTriggerName } from "./automation-kinds";
import { COMPANY_CONDITION_FIELDS } from "./company-condition-fields";
import { parseAutomationConditions } from "./parse-automation-conditions";

// Problems with the "Only if" conditions: unreadable, a check that does not fit the trigger, a question no longer on the form, an ID number
// question (which cannot be checked), or a value a company cannot have.
export async function problemsForConditions(ctx: Ctx, trigger: AutomationTriggerName, formId: string | null, raw: unknown): Promise<string[]> {
  let conditions;
  try {
    conditions = parseAutomationConditions(raw);
  } catch {
    return ["The conditions cannot be read. Edit them and save again."];
  }
  if (!("groups" in conditions)) return [];
  const rules = conditions.groups.flatMap((group) => group.rules);
  if (trigger === "COMPANY_CREATED") {
    const bad = rules.some((rule) => {
      const field = COMPANY_CONDITION_FIELDS.find((candidate) => candidate.key === rule.fieldKey);
      const needsValue = rule.operator === "equals" || rule.operator === "not_equals";
      return !field || (needsValue && !field.options.some((option) => option.value === rule.value));
    });
    return bad ? ["A condition does not fit a new company. Remove it, or choose a company type, status or risk rating."] : [];
  }
  if (rules.some((rule) => !rule.fieldKey.startsWith("answer."))) return ["A condition checks a company, which only a new-company automation can do. Remove it."];
  if (formId === null) return [];
  const fields = toAnswerFields(await getScopedDb(ctx).formField.findMany({ where: { formId } }));
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const problems: string[] = [];
  for (const group of conditions.groups) {
    for (const rule of group.rules) {
      const key = rule.fieldKey.slice("answer.".length);
      const field = byKey.get(key);
      const message = !field
        ? 'A condition uses a question that is no longer on the form ("' + key + '"). Remove it.'
        : field.isIdNumber
          ? 'A condition checks an ID number ("' + (field.label ?? key) + '"), which cannot be checked. Remove that condition.'
          : null;
      if (message && !problems.includes(message)) problems.push(message);
    }
  }
  return problems;
}
