import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cellContent } from "./cell-content";
import { EmptyState } from "./EmptyState";
import { columnClass } from "./column-class";
import { ColumnWidths } from "./ColumnWidths";
import { cx } from "./cx";
import type { DataColumn } from "./data-table-types";
import { pickVisibleColumns } from "./pick-visible-columns";
import { SELECT_COLUMN_KEY } from "./fixed-column-widths";
import { tableMinWidth } from "./table-min-width";

export type { DataColumn };

export interface DataTableProps<T> {
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey?: (row: T, index: number) => string;
  /** Makes the whole row a link: the first cell's link stretches over the row (class row-link). */
  rowHref?: (row: T) => string;
  /** When given, only the columns with these keys are shown. */
  visibleKeys?: readonly string[];
  /** Buttons for the last cell of each row, such as Edit. */
  rowActions?: (row: T) => ReactNode;
  /** The bold title of the empty table. */
  emptyText?: string;
  /** The line under the title, for example "Change the filters or the company selector to see more." */
  emptyHint?: string;
  /** false keeps the page scroll position when a row link opens a drawer (Link scroll={false}). */
  scroll?: boolean;
  /** Relative widths by column key. The columns share the table in that proportion (fixed layout), so they keep their place when the rows change or run out. */
  columnWidths?: Readonly<Record<string, number>>;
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
  scroll = true,
  columnWidths,
}: DataTableProps<T>) {
  const columns = pickVisibleColumns(allColumns, visibleKeys);
  const span = columns.length + (rowActions ? 1 : 0);
  const hasSelect = columns.some((column) => column.key === SELECT_COLUMN_KEY);
  const style = columnWidths ? { "--min": tableMinWidth(columns.filter((column) => column.key !== SELECT_COLUMN_KEY).map((column) => columnWidths[column.key] ?? 1), hasSelect, rowActions !== undefined) } as CSSProperties : undefined;
  return (
    <table className={cx("t", columnWidths && "cols-fixed")} style={style}>
      {columnWidths ? <ColumnWidths columns={columns} weights={columnWidths} actions={rowActions !== undefined} /> : null}
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key} className={columnClass(column)} title={columnWidths && column.key !== SELECT_COLUMN_KEY ? column.label : undefined}>
              {columnWidths && column.key === SELECT_COLUMN_KEY ? <span className="sr-only">{column.label}</span> : column.label}
            </th>
          ))}
          {rowActions ? <th className="num"><span className="sr-only">Actions</span></th> : null}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={span}>
              <EmptyState table title={emptyText} description={emptyHint} />
            </td>
          </tr>
        ) : (
          rows.map((row, index) => {
            const href = rowHref ? rowHref(row) : undefined;
            return (
              <tr key={rowKey ? rowKey(row, index) : String(index)} className={cx(href && "click")}>
                {columns.map((column, cellIndex) => {
                  const content = cellContent(row, column);
                  const sub = column.sub ? column.sub(row) : null;
                  const body =
                    href && cellIndex === 0 ? (
                      <Link href={href} className="row-link" scroll={scroll}>
                        {content}
                      </Link>
                    ) : (
                      content
                    );
                  return (
                    <td key={column.key} data-l={column.label} className={columnClass(column)} title={columnWidths && typeof content === "string" ? content : undefined}>
                      {sub ? (
                        <div className="cell-stack">
                          {body}
                          <div className="mut">{sub}</div>
                        </div>
                      ) : (
                        body
                      )}
                    </td>
                  );
                })}
                {rowActions ? <td className="num act">{rowActions(row)}</td> : null}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}
