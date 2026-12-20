// One option row as the builder editor sends it. origin is the stored option's index, or null for a new row.
// A nested choice: the same flags, and no further nesting.
export interface OptionChildRow {
  origin: number | null;
  originValue?: string | null;
  label: string;
  defaultSelected: boolean;
  requiredSelected: boolean;
  allowTextInput: boolean;
  textInputLabel: string | null;
  tooltipText: string | null;
  bodyHtml: string | null;
  childSelectionMode: "single" | "multiple";
}

export interface OptionRow extends OptionChildRow {
  children: OptionChildRow[];
  /** The stored values of its nested choices as the panel opened with them (an out-of-date panel is refused). */
  openedChildren?: string[];
}
