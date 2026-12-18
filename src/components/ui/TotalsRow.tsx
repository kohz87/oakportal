import type { ReactNode } from "react";
import { columnClass } from "./column-class";
import type { DataColumn } from "./data-table-types";
import { SELECT_COLUMN_KEY } from "./fixed-column-widths";

export interface TotalsRowProps<T> {
  columns: readonly DataColumn<T>[];
  /** The total to show under a column, by column key. Columns without one stay empty. */
  totals: Readonly<Record<string, ReactNode>>;
  label: string;
  hasActions: boolean;
}

// The foot row of a table that lists amounts: the label in the first column that is not the tick-box column, totals under
// the columns that have one.
export function TotalsRow<T>({ columns, totals, label, hasActions }: TotalsRowProps<T>) {
  const first = columns.findIndex((column) => column.key !== SELECT_COLUMN_KEY);
  return (
    <tfoot>
      <tr className="totals">
        {columns.map((column, index) => (
          <td key={column.key} data-l={column.label} className={columnClass(column)} data-col={column.key}>
            {index === first && totals[column.key] === undefined ? <b>{label}</b> : totals[column.key]}
          </td>
        ))}
        {hasActions ? <td className="act" /> : null}
      </tr>
    </tfoot>
  );
}
