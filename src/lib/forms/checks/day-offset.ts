// The days to add to the other date of a date question: the plain offset, or the one named by its conditional rule when that
// rule's question has the matching answer. Malformed values read as no offset (zero), and the other side's keys never count.
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

export function dayOffset(rules: FieldValidation, side: "min" | "max", answers: Record<string, unknown>): number {
  const base: unknown = side === "min" ? rules.minDateOffsetDays : rules.maxDateOffsetDays;
  const when: unknown = side === "min" ? rules.minDateOffsetDaysWhen : rules.maxDateOffsetDaysWhen;
  const plain = typeof base === "number" && Number.isFinite(base) ? Math.trunc(base) : 0;
  if (typeof when !== "object" || when === null || Array.isArray(when)) return plain;
  const { fieldKey, equals, offsetDays } = when as Record<string, unknown>;
  if (typeof fieldKey !== "string" || typeof equals !== "string") return plain;
  if (answers[fieldKey] !== equals) return plain;
  return typeof offsetDays === "number" && Number.isFinite(offsetDays) ? Math.trunc(offsetDays) : plain;
}
