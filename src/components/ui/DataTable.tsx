import Link from "next/link";
import type { ReactNode } from "react";
import { cellContent } from "./cell-content";
import { EmptyState } from "./EmptyState";
import { columnClass } from "./column-class";
import { ColumnWidths } from "./ColumnWidths";
import type { ColumnWidthMap } from "./column-width-kind";
import { cardsTier } from "./cards-tier";
import { cx } from "./cx";
import type { DataColumn } from "./data-table-types";
import { pickVisibleColumns } from "./pick-visible-columns";
import { SELECT_COLUMN_KEY } from "./fixed-column-widths";
import { minWidthStyle } from "./min-width-style";
import { widthClass } from "./width-class";

export type { DataColumn };

export interface DataTableProps<T> {
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey?: (row: T, index: number) => string;
  /** Makes the whole row a link: the first cell's link stretches over the row (class row-link). */
  rowHref?: (row: T) => string | undefined;
  /** When given, only the columns with these keys are shown. */
  visibleKeys?: readonly string[];
  /** Buttons for the last cell of each row, such as Edit. */
  rowActions?: (row: T) => ReactNode;
  /** The bold title of the empty table. */
  emptyText?: string;
  /** The line under the title, for example "Change the filters or the company selector to see more." */
  emptyHint?: string;
  /** A button under the empty text, such as Clear when a search emptied the table. */
  emptyAction?: ReactNode;
  /** false keeps the page scroll position when a row link opens a drawer (Link scroll={false}). */
  scroll?: boolean;
  /**
   * Widths by column key, for a table that never grows past its card. A number is a text column's weight: those columns share
   * what is left in that proportion and clip long text with an ellipsis (the full text is the title). A rem string such as
   * "7.5rem" marks a fixed column (pill, date, amount): it keeps its content's width, never less than that, and is never clipped.
   */
  columnWidths?: ColumnWidthMap;
  /** Width of whatever sits beside the table (a side card). A table whose columns do not fit the room left stacks its rows as cards up to a wider screen. */
  reservePx?: number;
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
  emptyAction,
  scroll = true,
  columnWidths,
  reservePx,
}: DataTableProps<T>) {
  const columns = pickVisibleColumns(allColumns, visibleKeys);
  const tier = columnWidths ? cardsTier(columns.map((column) => column.key), columnWidths, rowActions !== undefined, reservePx) : undefined;
  const span = columns.length + (rowActions ? 1 : 0);
  return (
    <table className={cx("t", columnWidths && "cols-fixed", tier && "cards-" + tier)}>
      {columnWidths ? <ColumnWidths columns={columns} widths={columnWidths} /> : null}
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key} className={cx(columnClass(column), widthClass(column.key, columnWidths))} style={minWidthStyle(column.key, columnWidths)} title={columnWidths && column.key !== SELECT_COLUMN_KEY ? column.label : undefined}>
              {columnWidths && column.key === SELECT_COLUMN_KEY ? <span className="sr-only">{column.label}</span> : column.label}
            </th>
          ))}
          {rowActions ? <th className="num fx"><span className="sr-only">Actions</span></th> : null}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={span}>
              <EmptyState table title={emptyText} description={emptyHint} action={emptyAction} />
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
                    <td key={column.key} data-l={column.label} className={cx(columnClass(column), widthClass(column.key, columnWidths))} title={columnWidths && typeof content === "string" ? content : undefined}>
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
                {rowActions ? <td className="num act fx">{rowActions(row)}</td> : null}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}
