// Checks a typed number against a number question's fixed minimum, maximum and exact value. Returns the plain message for the
// first problem, or null. A partial draft skips the minimum and the exact value. Formula bounds are not checked (not ported).
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { readNumberText } from "./read-number-text";

export function checkNumberRules(rules: FieldValidation, text: string, partial?: boolean): string | null {
  if (text.trim() === "") return null;
  const value = readNumberText(text);
  if (value === null) return "Enter a number.";
  if (!partial && typeof rules.min === "number" && value < rules.min) return "Enter a number of at least " + String(rules.min) + ".";
  if (typeof rules.max === "number" && value > rules.max) return "Enter a number of at most " + String(rules.max) + ".";
  if (!partial && typeof rules.equal === "number" && value !== rules.equal) return "Enter exactly " + String(rules.equal) + ".";
  return null;
}
