// One choice of a question as stored, whichever shape it was written in. The value is kept exactly as stored. The text
// keys are trimmed and a blank one reads as null. The stored entry is kept whole, so a write can hand it back unchanged.
export interface FieldChoice {
  value: string;
  label: string;
  defaultSelected: boolean;
  requiredSelected: boolean;
  bodyHtml: string | null;
  tooltipText: string | null;
  allowTextInput: boolean;
  textInputLabel: string | null;
  textInputPlaceholder: string | null;
  childSelectionMode: "multiple" | "single";
  childOptions: FieldChoice[];
  condition: Record<string, unknown> | null;
  stored: unknown;
}
