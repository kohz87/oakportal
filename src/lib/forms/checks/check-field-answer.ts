// Checks one typed answer against its question's type, input type and rules, and returns the plain message for the first break
// (or null). Email and phone run before the text rules; a typeless "Contact email" question is checked as an email too. Lists
// and every non-answer type are not checked here.
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { readInputType } from "@/lib/forms/input-type";
import { checkDateRules } from "./check-date-rules";
import { checkEmail } from "./check-email";
import { checkNumberRules } from "./check-number-rules";
import { checkPhone } from "./check-phone";
import { checkTextRules } from "./check-text-rules";
import { checkTimeZone } from "./check-time-zone";

export interface CheckFieldAnswerInput {
  type: string; // FormFieldType name
  inputType: string | null | undefined;
  rules: FieldValidation | undefined;
  label: string | null;
  answers: Record<string, unknown>; // everything answered, for relative dates
  today: string; // Singapore day
  partial?: boolean; // a draft: skip the rules an unfinished answer fails
}

export function checkFieldAnswer(input: CheckFieldAnswerInput, text: string): string | null {
  const rules = input.rules ?? readFieldValidation({});
  const partial = input.partial === true;
  if (input.type === "LONG_TEXT") return checkTextRules(rules, text, partial);
  if (input.type !== "SHORT_TEXT") return null;
  const inputType = readInputType(input.inputType);
  if (inputType === "shareholding_list" || inputType === "position_list") return null;
  if (inputType === "number") return checkNumberRules(rules, text, partial);
  if (inputType === "date") return checkDateRules(rules, text, input.answers, input.today, partial);
  if (inputType === "time_timezone") return checkTimeZone(text);
  const typeless = input.inputType === null || input.inputType === undefined || input.inputType === "";
  const emailByLabel = typeless && /e-?mail/i.test(input.label ?? "");
  if (inputType === "email" || emailByLabel) return checkEmail(text) ?? checkTextRules(rules, text, partial);
  if (inputType === "phone") return checkPhone(text) ?? checkTextRules(rules, text, partial);
  return checkTextRules(rules, text, partial);
}
