// Works out what a question save writes for the Rules tab: the answer type and the merged validation, or nothing when the save
// carries no rule change. The patch changes only its own keys (every other stored key stays as stored). A problem the patch
// introduces (a shortest length above the longest, an offset with no date question, ...) is refused in plain words; a problem
// the question already had (an imported value) is not blamed on this save. Throws a ValidationError, never writes.
import type { FormField } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { readInputType } from "@/lib/forms/input-type";
import { mergeFieldValidation } from "@/lib/forms/validation/merge-field-validation";
import { listRuleConflicts } from "./list-rule-conflicts";

// Rules that only make sense together: a conflict among them is the save's to answer for when the save touches any of them.
const RELATED: readonly (readonly string[])[] = [
  ["minLength", "maxLength"],
  ["min", "max", "equal"],
  ["minDate", "maxDate", "minDateFieldKey", "maxDateFieldKey", "minDateOffsetDays", "maxDateOffsetDays", "minDateOffsetMonths", "maxDateOffsetMonths"],
];

const ANSWER_TYPES: readonly (string | null)[] = [null, "text", "email", "phone", "number", "date", "time_timezone"];

export interface RulesSavePlan {
  inputType: string | undefined;
  /** The whole merged validation, or null when every key was cleared. Undefined: leave the stored validation alone. */
  validation: Record<string, unknown> | null | undefined;
}

export function planRulesSave(
  field: Pick<FormField, "key" | "type" | "inputType" | "validation">,
  change: { inputType?: string; rules?: Record<string, unknown> },
  dateFieldKeys: readonly string[],
): RulesSavePlan {
  if (change.inputType !== undefined && change.inputType !== (field.inputType ?? "text")) {
    if (field.type !== "SHORT_TEXT" || !ANSWER_TYPES.includes(readInputType(field.inputType))) {
      const message = "The answer type of this question cannot be changed.";
      throw new ValidationError(message, { inputType: [message] });
    }
  }
  if (change.rules === undefined || Object.keys(change.rules).length === 0) return { inputType: change.inputType, validation: undefined };
  const merged = mergeFieldValidation(field.validation, change.rules);
  const kind = change.inputType ?? field.inputType ?? null;
  const before = listRuleConflicts(mergeFieldValidation(field.validation, {}), field.inputType ?? null, field.key, dateFieldKeys);
  const after = listRuleConflicts(merged, kind, field.key, dateFieldKeys);
  const touched = (key: string) => key in change.rules! || RELATED.some((group) => group.includes(key) && group.some((other) => other in change.rules!));
  const added = Object.fromEntries(Object.entries(after).filter(([key, message]) => before[key] !== message || touched(key)));
  if (Object.keys(added).length > 0) {
    throw new ValidationError("Some rules need another look.", Object.fromEntries(Object.entries(added).map(([key, message]) => [key, [message]])));
  }
  return { inputType: change.inputType, validation: Object.keys(merged).length === 0 ? null : merged };
}
