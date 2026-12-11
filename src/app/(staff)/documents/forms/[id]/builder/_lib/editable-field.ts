import type { FormFieldType } from "@/generated/prisma/enums";

// One question as the builder edits it: its options and condition already read out of their Json columns.
export interface EditableField {
  id: string;
  key: string;
  label: string | null;
  type: FormFieldType;
  isRequired: boolean;
  choices: string[];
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
