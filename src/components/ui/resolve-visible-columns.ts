// A column the table can show or hide. Required columns are always shown.
export interface ColumnOption {
  key: string;
  label: string;
  required?: boolean;
  /** Not shown until the person ticks it in the Columns menu. */
  defaultHidden?: boolean;
}

// Returns the keys to show, in column order. Unknown keys are dropped and required columns are always included.
export function resolveVisibleColumns(columns: readonly ColumnOption[], keys: readonly string[]): string[] {
  const requested = new Set(keys);
  return columns
    .filter((column) => column.required === true || requested.has(column.key))
    .map((column) => column.key);
}
