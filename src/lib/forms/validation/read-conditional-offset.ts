// A date offset that applies only when another field has a given answer, from a stored object. The object is dropped as a
// whole unless fieldKey and equals are non-empty strings and offsetDays is a finite number in -3650 to 3650 (truncated).
import { readInt } from "@/lib/forms/read-json/read-int";
import { readText } from "@/lib/forms/read-json/read-text";
import type { ConditionalDateOffset } from "@/lib/forms/validation/field-validation";

export function readConditionalOffset(raw: unknown): ConditionalDateOffset | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rule = raw as Record<string, unknown>;
  const fieldKey = readText(rule.fieldKey, 120, "drop");
  const equals = typeof rule.equals === "string" && rule.equals.length > 0 && rule.equals.length <= 200 ? rule.equals : null;
  const offsetDays = readInt(rule.offsetDays, { min: -3650, max: 3650, over: "drop" });
  if (fieldKey === null || equals === null || offsetDays === null) return null;
  return { fieldKey, equals, offsetDays };
}
