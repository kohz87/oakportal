// Writes the editable model back to the stored shape. Each rule keeps the operator it was read with: an equals stays equals
// (evaluateFieldRule compares it strictly, so changing it would change the meaning). A simple rule is written in Oakportal's
// { fieldKey, equals } shape, so a stored simple rule reads back and writes back unchanged. Returns null for an empty model.
import type { ConditionModel, ConditionRule } from "./condition-model";

const VALUE_OPERATORS: readonly string[] = ["equals", "not_equals", "contains"];

export function writeConditionGroups(model: ConditionModel): unknown | null {
  const groups = model.groups
    .map((group) => ({ logic: group.logic, rules: group.rules.filter((rule) => rule.fieldKey !== "") }))
    .filter((group) => group.rules.length > 0);
  if (groups.length === 0) return null;

  const writeRule = (rule: ConditionRule): Record<string, unknown> => {
    if (rule.simple && rule.operator === "equals") return { fieldKey: rule.fieldKey, equals: rule.value };
    if (VALUE_OPERATORS.includes(rule.operator)) {
      const typed = rule.typed !== undefined && String(rule.typed) === rule.value ? rule.typed : rule.value;
      return { fieldKey: rule.fieldKey, operator: rule.operator, value: typed };
    }
    return { fieldKey: rule.fieldKey, operator: rule.operator };
  };

  if (groups.length === 1) {
    const [group] = groups;
    if (group.rules.length === 1) return writeRule(group.rules[0]);
    return { logic: group.logic, rules: group.rules.map(writeRule) };
  }

  // Several groups: an or of groups. A group of one rule is written as a group too, so it reads back as the same group.
  return {
    logic: "or",
    rules: groups.map((group) => ({ logic: group.logic, rules: group.rules.map(writeRule) })),
  };
}
