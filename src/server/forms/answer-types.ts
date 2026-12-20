import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { FormFieldType } from "@/generated/prisma/enums";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import type { StoredChoiceAnswer } from "./choices/choice-answer-types";
import type { MappingTarget } from "./mapping-targets";

// The shape of one field as the answer validator sees it. Built from a FormField row by the caller.
export interface FieldCondition {
  fieldKey: string;
  equals: string;
}

// What a choice question is checked against: its options with every flag, a minimum number of ticks, and whether a dropdown
// takes the person's own text. Without it a choice question is checked against the plain values in choices.
export interface ChoiceRules {
  options: readonly FieldChoice[];
  minSelected: number | null;
  allowCustom: boolean;
}

export interface AnswerField {
  key: string;
  type: FormFieldType;
  label: string | null;
  isRequired: boolean;
  choices: string[];
  mapTo: MappingTarget | null;
  isIdNumber: boolean;
  /** The stored show or hide rule, in any of its shapes (see rules/). */
  condition: unknown;
  /** Tells a repeat-group marker from a page break. */
  inputType?: string | null;
  /** The person filling in cannot change it, so it never blocks them. */
  isReadOnly?: boolean;
  /** The stored validation rules, read by readFieldValidation. Optional: a caller that does not set it gets no rule checks. */
  validation?: FieldValidation;
  /** The options and rules of a choice question (Other text, nested picks, option rules, minimum ticks). */
  choiceRules?: ChoiceRules;
}

// A text answer, a list of choices or uploaded file ids, a choice with its Other text or nested picks (Oakcloud's shape), or null
// when nothing was answered.
// Inside a repeating section the answer is one list with a slot per entry (text, a list of choices, or an ID number object).
export type AnswerValue = string | string[] | unknown[] | StoredChoiceAnswer | StoredChoiceAnswer[] | null;

export type ValidatedAnswers = Record<string, AnswerValue>;
