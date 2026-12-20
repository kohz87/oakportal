// The questions whose show or hide rule compares with a choice that only exists nested under another choice. The client never
// sees that choice, so the rule can never be met. Returns each such question's label once, in form order.
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readStoredList } from "@/lib/forms/options/read-stored-list";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

export function findRulesOnNestedChoices(
  fields: readonly { key: string; label: string | null; type: string; condition: unknown; options: unknown }[],
): string[] {
  const byKey = new Map(fields.map((field) => [field.key, field] as const));

  const nestedValuesOf = (options: unknown): Set<string> => {
    const found = new Set<string>();
    const visit = (list: unknown): void => {
      for (const item of readStoredList(list)) {
        if (item === null || typeof item !== "object" || Array.isArray(item)) continue;
        const children = (item as Record<string, unknown>).childOptions;
        if (!Array.isArray(children) || children.length === 0) continue;
        for (const child of readFieldOptions(children)) found.add(child.value);
        visit(children);
      }
    };
    visit(options);
    return found;
  };

  const comparedValues = (condition: unknown): { fieldKey: string; value: string }[] => {
    const out: { fieldKey: string; value: string }[] = [];
    const walk = (node: unknown): void => {
      if (!node || typeof node !== "object" || Array.isArray(node)) return;
      const item = node as Record<string, unknown>;
      if (Array.isArray(item.rules)) {
        for (const child of item.rules) walk(child);
        return;
      }
      if (typeof item.fieldKey !== "string" || item.fieldKey === "") return;
      const text = (raw: unknown): string | null => (typeof raw === "string" ? raw : typeof raw === "number" ? String(raw) : null);
      const equals = text(item.equals);
      const value = text(item.value);
      if (equals !== null && item.operator === undefined) {
        out.push({ fieldKey: item.fieldKey, value: equals });
      } else if (["equals", "not_equals", "contains"].includes(item.operator as string) && value !== null) {
        out.push({ fieldKey: item.fieldKey, value });
      }
    };
    walk(condition);
    return out;
  };

  const labels: string[] = [];
  for (const field of fields) {
    const flagged = comparedValues(field.condition).some(({ fieldKey, value }) => {
      const controller = byKey.get(fieldKey);
      // A question that is not a choice question has no choices to hide: its clients type the value.
      if (!controller || !CHOICE_TYPES.includes(controller.type)) return false;
      const topLevel = readFieldOptions(controller.options).some((entry) => entry.value === value);
      return !topLevel && nestedValuesOf(controller.options).has(value);
    });
    if (flagged) labels.push(field.label !== null && field.label.trim() !== "" ? field.label : "Untitled question");
  }
  return labels;
}
