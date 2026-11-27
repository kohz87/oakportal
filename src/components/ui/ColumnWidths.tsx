import type { CSSProperties } from "react";
import type { DataColumn } from "./data-table-types";

// Fixed width kept for the actions column (Edit and the like): enough for one small button at every screen width.
const ACTIONS_WIDTH = "6.5rem";

export interface ColumnWidthsProps<T> {
  columns: readonly DataColumn<T>[];
  /** Relative width by column key; a column with no entry counts as 1. */
  weights: Readonly<Record<string, number>>;
  /** True when the table has an actions column after the data columns. */
  actions: boolean;
}

// The colgroup of a fixed-layout table (class cols-fixed, from 901px up; below that rows stack and the widths are not used):
// the actions column has a fixed width and the data columns share the rest, in proportion to their weights.
export function ColumnWidths<T>({ columns, weights, actions }: ColumnWidthsProps<T>) {
  const weightOf = (key: string) => weights[key] ?? 1;
  const total = columns.reduce((sum, column) => sum + weightOf(column.key), 0);
  // With an actions column each share is taken of what that column leaves; without one it is a plain percentage.
  const share = (key: string) => {
    const fraction = weightOf(key) / total;
    return actions ? "calc((100% - " + ACTIONS_WIDTH + ") * " + fraction.toFixed(6) + ")" : (fraction * 100).toFixed(4) + "%";
  };
  return (
    <colgroup>
      {columns.map((column) => (
        <col key={column.key} style={{ "--w": share(column.key) } as CSSProperties} />
      ))}
      {actions ? <col style={{ "--w": ACTIONS_WIDTH } as CSSProperties} /> : null}
    </colgroup>
  );
}
