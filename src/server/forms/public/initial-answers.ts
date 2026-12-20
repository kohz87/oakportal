// The answers a page starts with. A fresh page gets each question's default and its preselected choices; a resumed draft keeps
// what was saved (a default the person cleared does not come back) and gets the fixed defaults of read-only and hidden questions. ID numbers are never taken from a draft. A date that always
// defaults to today is today in both cases, and a read-only question shows its default too.
import { fieldDefaultAnswer } from "@/lib/forms/checks/field-default-answer";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { applyAlwaysToday } from "./apply-always-today";
import { defaultChoiceAnswers } from "./default-choice-answers";
import { spreadSectionDefaults } from "./spread-section-defaults";
import { fillFixedAnswers } from "./fill-fixed-answers";
import { omitIdNumberAnswers } from "./omit-id-number-answers";
import type { PublicFormField } from "./public-form-view";

export function initialAnswers(fields: readonly PublicFormField[], draftAnswers: Record<string, unknown> | null, today: string): Record<string, unknown> {
  const defaults: Record<string, unknown> = {};
  for (const field of fields) {
    const value = fieldDefaultAnswer(
      {
        type: field.type,
        inputType: field.inputType,
        rules: field.validation ?? readFieldValidation({}),
        choices: field.options.map((option) => option.value),
      },
      today,
    );
    if (value !== null) defaults[field.key] = value;
  }
  // Inside a section every entry starts with the default, not only the first.
  const spread = spreadSectionDefaults(fields, defaults, draftAnswers ?? {});
  // A saved draft is given only the defaults nobody can change (read-only and hidden questions): a typed default the person cleared stays
  // cleared, and the questions not shown yet get theirs from answersWithUnvisitedDefaults.
  const fixed = Object.fromEntries(fields.filter((field) => field.isReadOnly || field.type === "HIDDEN").flatMap((field) => (field.key in spread ? [[field.key, spread[field.key]]] : [])));
  const answers = draftAnswers === null ? { ...spread, ...defaultChoiceAnswers(fields) } : fillFixedAnswers(fixed, omitIdNumberAnswers(fields, draftAnswers));
  return applyAlwaysToday(fields, answers, today);
}
