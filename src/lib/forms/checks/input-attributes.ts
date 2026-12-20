// The browser attributes for one question, from the same rules the server checks: the box type, length limits, number range
// and date range. A question with no rules gets only its type, so the server stays the only judge of what is allowed.
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { readInputType } from "@/lib/forms/input-type";
import { dateBounds } from "./date-bounds";

export interface InputAttributes {
  type: "text" | "email" | "tel" | "number" | "date";
  inputMode?: "email" | "tel" | "decimal";
  min?: string | number;
  max?: string | number;
  step?: "any";
  minLength?: number;
  maxLength?: number;
  autoComplete?: string;
}

export function inputAttributes(input: {
  type: string;
  inputType: string | null | undefined;
  rules: FieldValidation | undefined;
  answers: Record<string, unknown>;
  today: string;
}): InputAttributes {
  const rules = input.rules ?? readFieldValidation({});
  const lengths: { minLength?: number; maxLength?: number } = {};
  if (typeof rules.minLength === "number") lengths.minLength = rules.minLength;
  if (typeof rules.maxLength === "number") lengths.maxLength = rules.maxLength;
  if (input.type !== "SHORT_TEXT" && input.type !== "LONG_TEXT") return { type: "text" };
  if (input.type === "LONG_TEXT") return { type: "text", ...lengths };
  const inputType = readInputType(input.inputType);
  if (inputType === "number") {
    const attributes: InputAttributes = { type: "number", step: "any", inputMode: "decimal" };
    const low = typeof rules.equal === "number" ? rules.equal : rules.min;
    const high = typeof rules.equal === "number" ? rules.equal : rules.max;
    if (typeof low === "number") attributes.min = low;
    if (typeof high === "number") attributes.max = high;
    return attributes;
  }
  if (inputType === "date") return { type: "date", ...dateBounds(rules, input.answers, input.today) };
  if (inputType === "email") return { type: "email", inputMode: "email", autoComplete: "email", ...lengths };
  if (inputType === "phone") return { type: "tel", inputMode: "tel", autoComplete: "tel", ...lengths };
  return { type: "text", ...lengths };
}
