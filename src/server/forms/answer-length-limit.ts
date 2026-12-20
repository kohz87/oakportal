import { isListInputType } from "@/lib/forms/is-list-input-type";
import { readInputType } from "@/lib/forms/input-type";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

const SHORT_LIMIT = 500;
const LONG_LIMIT = 20000;
const SIGNATURE_LIMIT = 200;
const RULE_LIMIT = 5000;
const TYPED_TEXT_INPUTS: readonly (string | null)[] = [null, "text", "email", "phone"];

// Most characters a typed answer to this question may have: the question's own longest length when it stores one (1 to 5,000,
// for a text box or a long text), else the standard 500, 20,000 or 200.
export function answerLengthLimit(field: { type: string; inputType?: string | null; validation?: FieldValidation }): number {
  const own = field.validation?.maxLength;
  const text = field.type === "LONG_TEXT" || (field.type === "SHORT_TEXT" && TYPED_TEXT_INPUTS.includes(readInputType(field.inputType)));
  if (text && typeof own === "number" && Number.isInteger(own) && own >= 1 && own <= RULE_LIMIT) return own;
  if (field.type === "LONG_TEXT" || field.type === "HIDDEN" || isListInputType(field.inputType)) return LONG_LIMIT;
  if (field.type === "SIGNATURE") return SIGNATURE_LIMIT;
  return SHORT_LIMIT;
}
