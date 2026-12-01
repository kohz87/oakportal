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
}
