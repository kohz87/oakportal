import { readAutoApplyMarks } from "./read-auto-apply-marks";

// True when a person has accepted or rejected a field of the item. The fields an automation claimed or wrote are its own, not a person's.
export function hasPersonDecision(fields: readonly { id: string; decision: string }[], changes: unknown): boolean {
  const marks = readAutoApplyMarks(changes);
  const own = new Set([...marks.written, ...(marks.claim?.fieldIds ?? [])]);
  return fields.some((field) => field.decision !== "PENDING" && !own.has(field.id));
}
