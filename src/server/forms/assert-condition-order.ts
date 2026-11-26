import { ValidationError } from "@/lib/errors";

export interface ConditionOrderField {
  key: string;
  position: number;
  condition: { fieldKey: string } | null;
}

// A question can only be shown or hidden by an answer given above it. A condition that points at a missing field, or at
// one that comes later (or at itself), would hide the question for good, so it is refused.
export function assertConditionOrder(fields: readonly ConditionOrderField[]): void {
  const positionByKey = new Map(fields.map((field) => [field.key, field.position] as const));
  const problems: Record<string, string[]> = {};
  for (const field of fields) {
    if (!field.condition) continue;
    const controllerPosition = positionByKey.get(field.condition.fieldKey);
    if (controllerPosition === undefined) {
      problems[field.key] = ["The condition points at a question that is not on this form."];
    } else if (controllerPosition >= field.position) {
      problems[field.key] = ["The condition must point at a question above this one."];
    }
  }
  if (Object.keys(problems).length > 0) {
    throw new ValidationError("A condition points at the wrong question.", problems);
  }
}
