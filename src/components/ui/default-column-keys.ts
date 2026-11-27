import type { ColumnOption } from "./resolve-visible-columns";

// The keys shown before the person chooses: every column except those marked defaultHidden (required columns always stay).
export function defaultColumnKeys(columns: readonly ColumnOption[]): string[] {
  return columns.filter((column) => column.required === true || column.defaultHidden !== true).map((column) => column.key);
}
