import type { FormFieldType } from "@/generated/prisma/enums";
import type { MappingTarget } from "./mapping-targets";

// The shape of one field as the answer validator sees it. Built from a FormField row by the caller.
export interface FieldCondition {
  fieldKey: string;
  equals: string;
}

export interface AnswerField {
  key: string;
  type: FormFieldType;
  label: string | null;
  isRequired: boolean;
  choices: string[];
  mapTo: MappingTarget | null;
  isIdNumber: boolean;
  condition: FieldCondition | null;
  /** The person filling in cannot change it, so it never blocks them. */
  isReadOnly?: boolean;
}

// A text answer, a list of choices or uploaded file ids, or null when nothing was answered.
export type AnswerValue = string | string[] | null;

export type ValidatedAnswers = Record<string, AnswerValue>;
