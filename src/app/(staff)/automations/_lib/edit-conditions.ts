import type { AutomationConditions, AutomationGroup, AutomationRule } from "@/server/automations/automation-conditions-schema";

// One edit to the "Only if" conditions. Each keeps the model in the stored shape ({} or groups), so the save never needs converting.
export type ConditionEdit =
  | { kind: "addGroup"; firstKey: string }
  | { kind: "removeGroup"; group: number }
  | { kind: "setLogic"; group: number; logic: "and" | "or" }
  | { kind: "addRule"; group: number; firstKey: string }
  | { kind: "removeRule"; group: number; rule: number }
  | { kind: "setRule"; group: number; rule: number; patch: Partial<AutomationRule> }
  | { kind: "clear" };

const NEW_RULE_OPERATOR = "equals" as const;

// Applies one edit and returns the new conditions. Pure: the input is not changed. A rule that no longer needs an answer drops its value.
export function editConditions(conditions: AutomationConditions, edit: ConditionEdit): AutomationConditions {
  if (edit.kind === "clear") return {};
  const groups: AutomationGroup[] = "groups" in conditions ? conditions.groups.map((group) => ({ logic: group.logic, rules: [...group.rules] })) : [];
  if (edit.kind === "addGroup") {
    groups.push({ logic: "and", rules: [{ fieldKey: edit.firstKey, operator: NEW_RULE_OPERATOR, value: "" }] });
  } else if (edit.kind === "removeGroup") {
    groups.splice(edit.group, 1);
  } else if (edit.kind === "setLogic") {
    const target = groups[edit.group];
    if (target) target.logic = edit.logic;
  } else if (edit.kind === "addRule") {
    groups[edit.group]?.rules.push({ fieldKey: edit.firstKey, operator: NEW_RULE_OPERATOR, value: "" });
  } else if (edit.kind === "removeRule") {
    const group = groups[edit.group];
    if (group) group.rules.splice(edit.rule, 1);
    if (group && group.rules.length === 0) groups.splice(edit.group, 1);
  } else {
    const group = groups[edit.group];
    const current = group?.rules[edit.rule];
    if (group && current) {
      const next: AutomationRule = { ...current, ...edit.patch };
      if (next.operator === "is_empty" || next.operator === "not_empty") delete next.value;
      else if (next.value === undefined) next.value = "";
      group.rules[edit.rule] = next;
    }
  }
  return groups.length === 0 ? {} : { groups };
}
