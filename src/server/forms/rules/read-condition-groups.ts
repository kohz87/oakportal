// Reads a stored show or hide rule into the editable model. Returns null when the rule cannot be held by the model (a nested
// group inside an and group, an unknown operator, an object value, an empty group, a malformed node). A null rule is kept
// read-only by the builder. Pure: never throws, never changes the input.
import type { ConditionGroup, ConditionModel, ConditionOperator, ConditionRule } from "./condition-model";

const OPERATORS: readonly ConditionOperator[] = ["equals", "not_equals", "contains", "is_empty", "not_empty", "is_visible", "is_not_visible"];
const VALUE_OPERATORS: readonly ConditionOperator[] = ["equals", "not_equals", "contains"];

export function readConditionGroups(raw: unknown): ConditionModel | null {
  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);
  // A missing logic is and, as Oakcloud reads it.
  const readLogic = (value: unknown): "and" | "or" | null => (value === undefined || value === "and" ? "and" : value === "or" ? "or" : null);

  // One leaf: Oakportal's { fieldKey, equals } shape, or Oakcloud's { fieldKey, operator, value }.
  const readLeaf = (node: Record<string, unknown>): ConditionRule | null => {
    if (typeof node.fieldKey !== "string" || node.fieldKey === "") return null;
    const fieldKey = node.fieldKey;
    if (typeof node.equals === "string" && node.operator === undefined) {
      return { fieldKey, operator: "equals", value: node.equals, simple: true };
    }
    const operator = OPERATORS.find((known) => known === node.operator);
    if (operator === undefined) return null;
    const stored = node.value;
    if (stored === undefined || stored === null) {
      if (VALUE_OPERATORS.includes(operator)) return null;
      return { fieldKey, operator, value: "", simple: false };
    }
    // Numbers and booleans are shown as their text.
    if (typeof stored === "string") return { fieldKey, operator, value: stored, simple: false };
    if (typeof stored === "number" || typeof stored === "boolean") return { fieldKey, operator, value: String(stored), simple: false, typed: stored };
    return null;
  };

  // A group of leaves only: an and/or join. A nested group is never held.
  const readGroup = (node: Record<string, unknown>): ConditionGroup | null => {
    if (!Array.isArray(node.rules) || node.rules.length === 0) return null;
    const logic = readLogic(node.logic);
    if (logic === null) return null;
    const rules: ConditionRule[] = [];
    for (const child of node.rules) {
      if (!isRecord(child) || child.rules !== undefined) return null;
      const rule = readLeaf(child);
      if (rule === null) return null;
      rules.push(rule);
    }
    return { logic, rules };
  };

  if (raw === null || raw === undefined) return { groups: [] };
  if (!isRecord(raw)) return null;
  if (Object.keys(raw).length === 0) return { groups: [] };

  if (raw.rules === undefined) {
    const rule = readLeaf(raw);
    return rule === null ? null : { groups: [{ logic: "and", rules: [rule] }] };
  }

  if (!Array.isArray(raw.rules) || raw.rules.length === 0) return null;
  const logic = readLogic(raw.logic);
  if (logic === null || !raw.rules.every(isRecord)) return null;
  const children = raw.rules as Record<string, unknown>[];
  const hasGroupChild = children.some((child) => child.rules !== undefined);

  if (logic === "and") {
    // An and group holding a nested group cannot be shown as one group.
    if (hasGroupChild) return null;
    const group = readGroup(raw);
    return group === null ? null : { groups: [group] };
  }

  // An or group of leaves only is one group joined by or.
  if (!hasGroupChild) {
    const group = readGroup(raw);
    return group === null ? null : { groups: [group] };
  }

  // An or group with nested groups: each nested group is a group, and each bare leaf is a group of one rule.
  const groups: ConditionGroup[] = [];
  for (const child of children) {
    if (child.rules !== undefined) {
      const group = readGroup(child);
      if (group === null) return null;
      groups.push(group);
    } else {
      const rule = readLeaf(child);
      if (rule === null) return null;
      groups.push({ logic: "and", rules: [rule] });
    }
  }
  return { groups };
}
