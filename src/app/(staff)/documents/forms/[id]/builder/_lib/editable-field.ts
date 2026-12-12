import type { FormFieldType } from "@/generated/prisma/enums";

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
}

// One question as the builder edits it: its options and condition already read out of their Json columns.
export interface EditableField {
  id: string;
  key: string;
  label: string | null;
  type: FormFieldType;
  isRequired: boolean;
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
  mapTo: string | null;
  presetId: string | null;
  condition: { fieldKey: string; equals: string } | null;
  /** Tells a repeat-group marker from a page break. */
  inputType?: string | null;
  /** True when the stored rule is one Oakportal cannot check. */
  conditionUnsupported?: boolean;
  /** True when the rule came from the imported form (condition then reads null); a plain save keeps it. */
  hasImportedRule?: boolean;
  /** The imported rule in plain words; null when it cannot be checked. */
  ruleSummary?: string | null;
}
