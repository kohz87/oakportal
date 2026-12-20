// Finds the questions whose show or hide rule reads a question that is missing, below it, or itself. Works on any rule shape,
// through ruleFieldKeys, so a group rule is checked as well as a simple one. Returns question key to message; {} when none.
import { ruleFieldKeys } from "./rule-field-keys";

export function findConditionOrderProblems(fields: readonly { key: string; position: number; condition: unknown }[]): Record<string, string> {
  const positionByKey = new Map(fields.map((field) => [field.key, field.position] as const));
  const problems: Record<string, string> = {};
  for (const field of fields) {
    if (field.condition === null || field.condition === undefined) continue;
    for (const fieldKey of ruleFieldKeys(field.condition)) {
      const controllerPosition = positionByKey.get(fieldKey);
      if (controllerPosition === undefined) {
        problems[field.key] = "The condition points at a question that is not on this form.";
        break;
      }
      if (controllerPosition >= field.position) {
        problems[field.key] = "The condition must point at a question above this one.";
        break;
      }
    }
  }
  return problems;
}
