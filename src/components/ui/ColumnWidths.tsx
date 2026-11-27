import type { CSSProperties } from "react";
import type { DataColumn } from "./data-table-types";
import { ACTIONS_WIDTH, DATA_SHARE, SELECT_COLUMN_KEY, SELECT_WIDTH } from "./fixed-column-widths";

export interface ColumnWidthsProps<T> {
  columns: readonly DataColumn<T>[];
  /** Relative width by column key; a column with no entry counts as 1. */
  weights: Readonly<Record<string, number>>;
  /** True when the table has an actions column after the data columns. */
  actions: boolean;
}

// The colgroup of a fixed-layout table (class cols-fixed, from 901px up; below that rows stack and the widths are not used).
// The select and actions columns have fixed widths; the data columns carry plain percentages (in proportion to their weights,
// adding up to DATA_SHARE) and the browser fits them into what the fixed columns leave. A calc() mixing % and rem on a <col>
// is not used: browsers treat it as auto, which gave every column the same width.
export function ColumnWidths<T>({ columns, weights, actions }: ColumnWidthsProps<T>) {
  const weightOf = (key: string) => weights[key] ?? 1;
  const data = columns.filter((column) => column.key !== SELECT_COLUMN_KEY);
  const total = data.reduce((sum, column) => sum + weightOf(column.key), 0);
  return (
    <colgroup>
      {columns.map((column) => (
        <col
          key={column.key}
          style={{ "--w": column.key === SELECT_COLUMN_KEY ? SELECT_WIDTH : ((weightOf(column.key) / total) * DATA_SHARE).toFixed(4) + "%" } as CSSProperties}
        />
      ))}
      {actions ? <col style={{ "--w": ACTIONS_WIDTH } as CSSProperties} /> : null}
    </colgroup>
  );
}
