import type { CSSProperties } from "react";
import type { DataColumn } from "./data-table-types";
import { isFixedWidth, type ColumnWidthMap } from "./column-width-kind";

export interface ColumnWidthsProps<T> {
  columns: readonly DataColumn<T>[];
  /** A number is a text column's share (its weight); a rem string is a fixed column's minimum width. */
  widths: ColumnWidthMap;
}

// The colgroup of a table with set column widths (class cols-fixed, on every width but phones, where rows stack and it is not used).
// data-col lets ScrollBox hide a column's col together with its cells.
// Only the text columns carry a width, a percentage in proportion to their weights; the fixed columns (pills, dates, amounts,
// select, actions) take the width of their content, never less than the rem on their header cell, and never shrink.
// The browser then gives the text columns what is left, so the table never grows past its card.
export function ColumnWidths<T>({ columns, widths }: ColumnWidthsProps<T>) {
  const text = columns.filter((column) => !isFixedWidth(column.key, widths));
  const total = text.reduce((sum, column) => sum + (Number(widths[column.key]) || 1), 0);
  return (
    <colgroup>
      {columns.map((column) =>
        isFixedWidth(column.key, widths) ? (
          <col key={column.key} data-col={column.key} />
        ) : (
          <col key={column.key} style={{ "--col-w": (((Number(widths[column.key]) || 1) / total) * 100).toFixed(3) + "%" } as CSSProperties} data-col={column.key} />
        ),
      )}
    </colgroup>
  );
}
