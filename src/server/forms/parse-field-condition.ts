import type { FieldCondition } from "./answer-types";

// Reads the condition column: { fieldKey, equals } or null. Anything else reads as no condition.
export function parseFieldCondition(raw: unknown): FieldCondition | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.fieldKey !== "string" || typeof value.equals !== "string") return null;
  return { fieldKey: value.fieldKey, equals: value.equals };
}
