import type { CSSProperties } from "react";
import type { DataColumn } from "./data-table-types";

// Share of the table kept for the actions column (Edit and the like).
const ACTIONS_PERCENT = 8;

export interface ColumnWidthsProps<T> {
  columns: readonly DataColumn<T>[];
  /** Relative width by column key; a column with no entry counts as 1. */
  weights: Readonly<Record<string, number>>;
  /** True when the table has an actions column after the data columns. */
  actions: boolean;
}

// The colgroup of a fixed-layout table (class cols-fixed, from 901px up; below that rows stack and the widths are not used):
// the data columns share what the actions column leaves, in proportion to their weights.
export function ColumnWidths<T>({ columns, weights, actions }: ColumnWidthsProps<T>) {
  const weightOf = (key: string) => weights[key] ?? 1;
  const total = columns.reduce((sum, column) => sum + weightOf(column.key), 0);
  const room = actions ? 100 - ACTIONS_PERCENT : 100;
  return (
    <colgroup>
      {columns.map((column) => (
        <col key={column.key} style={{ "--w": (room * weightOf(column.key)) / total + "%" } as CSSProperties} />
      ))}
      {actions ? <col style={{ "--w": ACTIONS_PERCENT + "%" } as CSSProperties} /> : null}
    </colgroup>
  );
}
