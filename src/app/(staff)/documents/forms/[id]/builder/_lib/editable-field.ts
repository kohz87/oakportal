import type { FormFieldType } from "@/generated/prisma/enums";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import type { RepeatSettings } from "@/server/forms/repeat/repeat-types";
import type { FieldSetup } from "./field-setup";
import type { OptionDraft } from "./option-draft";

/** One choice a show or hide rule can wait for: the stored value and the wording the client reads. */
export interface RuleChoice {
  value: string;
  label: string;
}

/** An earlier question a rule can read. */
export interface RuleSourceField {
  key: string;
  label: string;
  choices?: RuleChoice[];
  /** A tick-boxes question: its answer is a list, so "is" would never match; the rule row offers "includes". */
  multiple?: boolean;
}

// One question as the builder edits it: its options and condition already read out of their Json columns.
export interface EditableField {
  id: string;
  /** The question as it was when the page was made (questionVersion): every save sends it back. */
  version: string;
  key: string;
  label: string | null;
  type: FormFieldType;
  isRequired: boolean;
  /** The question holds an ID number (the same rule as submissions). */
  isIdNumber?: boolean;
  choices: string[];
  /** Choices already selected when the client opens the form. */
  preselectedChoices?: string[];
  /** Choices always ticked, which the client cannot untick. */
  lockedChoices?: string[];
  /** The choices a rule on a later question can wait for; undefined when there are none. */
  ruleChoices?: RuleChoice[];
  /** Plain sentences for the choice problems of this question (shown in the builder, never blocking). */
  optionProblems?: string[];
  /** A choice question with no choice a client could pick. */
  noChoices?: boolean;
  /** Imported choices: one line changed in place keeps the stored value. */
  rewordKeepsValue?: boolean;
  /** The choices as editor rows: each keeps the index of the stored choice it came from, so rewording keeps its stored value. */
  optionDrafts?: OptionDraft[];
  /** The choice display settings stored on the question (Oakcloud's layout, side-by-side, minimum and own-answer keys). */
  choiceSettings?: { layout: "list" | "buttons" | "row"; inlineRight: boolean; minSelected: number | null; allowCustom: boolean };
  /** The list the question is linked to (its choices come from the list), or null. */
  linkedPresetId?: string | null;
  /** An older copy of a list: its choices were copied onto the question and are not kept in step with the list. */
  copiedPresetId?: string | null;
  mapTo: string | null;
  presetId: string | null;
  /** The stored rule when it is Oakportal's own simple one, else null. */
  condition: { fieldKey: string; equals: string } | null;
  /** The stored rule as it is, whatever its shape: the Conditions tab reads it. */
  conditionRaw?: unknown;
  /** True when the rule is there but the editor cannot hold it: it is shown in words and can only be removed. */
  ruleUneditable?: boolean;
  /** What the Setup tab edits, read from the stored question. */
  setup?: FieldSetup;
  /** Tells a repeat-group marker from a page break. */
  inputType?: string | null;
  /** The stored validation rules, read by readFieldValidation (the Rules tab edits them). */
  rules?: FieldValidation;
  /** True when the stored rule is one Oakportal cannot check. */
  conditionUnsupported?: boolean;
  /** Share of the form's column (25, 33, 50, 66, 75 or 100). */
  layoutWidth?: number;
  /** The question starts a new row (stored as layoutBreakBefore). */
  breakBefore?: boolean;
  /** A page break that starts a page (not a repeat marker). */
  isPageBreak?: boolean;
  /** The rule in plain words when it has one; null when there is none or it cannot be checked. */
  ruleSummary?: string | null;
  /** A repeating section's start marker only: its settings and the questions inside it (for the section form). */
  repeat?: { settings: RepeatSettings; members: { key: string; label: string }[] };
  /** The title of the repeating section the question is inside; null or missing outside one. */
  sectionTitle?: string | null;
}
