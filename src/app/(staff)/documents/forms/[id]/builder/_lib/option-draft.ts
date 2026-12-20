// One option as the builder editor holds it while a person types. rowId is only for focus (client side); origin is the stored
// option's index, or null for a new row.
export interface OptionDraft {
  rowId: string;
  origin: number | null;
  originValue: string | null;
  label: string;
  defaultSelected: boolean;
  requiredSelected: boolean;
  allowTextInput: boolean;
  textInputLabel: string | null;
  tooltipText: string | null;
  bodyHtml: string | null;
  hasRule: boolean;
  childSelectionMode: "single" | "multiple";
  children: OptionDraft[];
  /** The stored values of its nested choices when the panel opened. */
  openedChildren: string[];
}
