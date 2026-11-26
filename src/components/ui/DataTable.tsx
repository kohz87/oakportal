import Link from "next/link";
import type { ReactNode } from "react";
import { cellContent } from "./cell-content";
import { columnClass } from "./column-class";
import { cx } from "./cx";
import type { DataColumn } from "./data-table-types";
import { Icon } from "./Icon";
import { pickVisibleColumns } from "./pick-visible-columns";

export type { DataColumn };

export interface DataTableProps<T> {
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey?: (row: T, index: number) => string;
  rowHref?: (row: T) => string;
  /** When given, only the columns with these keys are shown. */
  visibleKeys?: readonly string[];
  /** Buttons for the last cell of each row, such as Edit. */
  rowActions?: (row: T) => ReactNode;
  emptyText?: string;
  emptyHint?: string;
}

export function DataTable<T>({
  columns: allColumns,
  rows,
  rowKey,
  rowHref,
  visibleKeys,
  rowActions,
  emptyText = "Nothing here",
  emptyHint,
}: DataTableProps<T>) {
  const columns = pickVisibleColumns(allColumns, visibleKeys);
  const span = columns.length + (rowActions ? 1 : 0);
  return (
    <table className="t">
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key} className={columnClass(column)}>
              {column.label}
            </th>
          ))}
          {rowActions ? <th className="w-nowrap" aria-label="Actions" /> : null}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={span}>
              <div className="empty">
                <Icon name="inbox" size={22} />
                <b>{emptyText}</b>
                {emptyHint ? <span>{emptyHint}</span> : null}
              </div>
            </td>
          </tr>
        ) : (
          rows.map((row, index) => {
            const href = rowHref ? rowHref(row) : undefined;
            return (
              <tr key={rowKey ? rowKey(row, index) : String(index)} className={cx(href && "click")}>
                {columns.map((column, cellIndex) => {
                  const content = cellContent(row, column);
                  return (
                    <td key={column.key} data-l={column.label} className={columnClass(column)}>
                      {href && cellIndex === 0 ? <Link href={href}>{content}</Link> : content}
                    </td>
                  );
                })}
                {rowActions ? <td className="w-nowrap">{rowActions(row)}</td> : null}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}
