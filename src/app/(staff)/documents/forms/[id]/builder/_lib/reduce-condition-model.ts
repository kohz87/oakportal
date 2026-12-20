import type { ConditionModel, ConditionRule } from "@/server/forms/rules/condition-model";

// One edit the conditions editor can make. Indexes are into the groups (i) and the rules of a group (j).
export type ConditionAction =
  | { kind: "addGroup"; firstKey: string }
  | { kind: "removeGroup"; i: number }
  | { kind: "setLogic"; i: number; logic: "and" | "or" }
  | { kind: "addRule"; i: number; firstKey: string }
  | { kind: "removeRule"; i: number; j: number }
  | { kind: "setRule"; i: number; j: number; partial: Partial<ConditionRule> }
  | { kind: "clear" };

const NO_VALUE_OPERATORS: readonly ConditionRule["operator"][] = ["is_empty", "not_empty", "is_visible", "is_not_visible"];

// Returns the model after one edit. The input is never changed; an index out of range changes nothing. A rule that
// names no value (an empty check, a visibility check) keeps no value; a rule whose question changes loses its value.
export function reduceConditionModel(model: ConditionModel, action: ConditionAction): ConditionModel {
  const newRule = (fieldKey: string): ConditionRule => ({ fieldKey, operator: "equals", value: "", simple: true });
  const mapGroup = (i: number, change: (group: ConditionModel["groups"][number]) => ConditionModel["groups"][number] | null): ConditionModel => ({
    groups: model.groups.flatMap((group, at) => {
      if (at !== i) return [group];
      const next = change(group);
      return next ? [next] : [];
    }),
  });

  switch (action.kind) {
    case "addGroup":
      return { groups: [...model.groups, { logic: "and", rules: [newRule(action.firstKey)] }] };
    case "removeGroup":
      return { groups: model.groups.filter((_, at) => at !== action.i) };
    case "setLogic":
      return mapGroup(action.i, (group) => ({ ...group, logic: action.logic }));
    case "addRule":
      return mapGroup(action.i, (group) => ({ ...group, rules: [...group.rules, newRule(action.firstKey)] }));
    case "removeRule":
      return mapGroup(action.i, (group) => {
        const rules = group.rules.filter((_, at) => at !== action.j);
        return rules.length > 0 ? { ...group, rules } : null;
      });
    case "setRule":
      return mapGroup(action.i, (group) => ({
        ...group,
        rules: group.rules.map((rule, at) => {
          if (at !== action.j) return rule;
          const questionChanged = action.partial.fieldKey !== undefined && action.partial.fieldKey !== rule.fieldKey;
          const merged: ConditionRule = { ...rule, ...action.partial };
          if (questionChanged) merged.value = "";
          // Only a plain "is" can be written in the simple { fieldKey, equals } shape; any other operator must be written in full.
          if (merged.operator !== "equals") merged.simple = false;
          if (NO_VALUE_OPERATORS.includes(merged.operator)) merged.value = "";
          // A stored number or yes/no value is written back as that type only while its text is untouched.
          if (merged.typed !== undefined && (questionChanged || String(merged.typed) !== merged.value)) delete merged.typed;
          return merged;
        }),
      }));
    case "clear":
      return { groups: [] };
  }
}
