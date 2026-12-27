import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { cellContent } from "./cell-content";
import { EmptyState } from "./EmptyState";
import { columnClass } from "./column-class";
import { ColumnWidths } from "./ColumnWidths";
import { isFixedWidth, type ColumnWidthMap } from "./column-width-kind";
import { columnMinWidth } from "./column-min-width";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { cellTitle } from "./cell-title";
import { ScrollBox } from "./ScrollBox";
import { SortHeader } from "./SortHeader";
import { TotalsRow } from "./TotalsRow";
import { cx } from "./cx";
import type { DataColumn } from "./data-table-types";
import { pickVisibleColumns } from "./pick-visible-columns";
import { SELECT_COLUMN_KEY } from "./fixed-column-widths";
import { minWidthStyle } from "./min-width-style";
import { widthClass } from "./width-class";
import { wrapCell } from "./wrap-cell";

export type { DataColumn };

// In a table with set column widths, a cell whose own text (the second line does not count) is longer than this may be clipped, so it
// carries the full text as a hover title from the start. TruncationTitles adds the title to shorter text that turns out to be cut.
const LONG_TEXT = 20;
// The width of the row-actions cell (two small buttons).
const ACTIONS_PX = 104;

/** Sortable headers. The table sorts the rows it is given, unless presorted (a list the page already sorted before cutting it into pages). */
export interface DataTableSort {
  /** The order now (from readSort), or none for the list's own order. */
  current?: SortState;
  /** The list's link with its filters, such as "/companies?stage=onboarding"; a header adds ?sort= and ?dir=. */
  baseHref: string;
  presorted?: boolean;
}

export interface DataTableProps<T> {
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey?: (row: T, index: number) => string;
  /** Makes the whole row a link: the first cell's link stretches over the row (class row-link). linkKey picks another cell. */
  rowHref?: (row: T) => string | undefined;
  /** The column whose cell carries the row link; the first cell when not given. */
  linkKey?: string;
  /** When given, only the columns with these keys are shown. */
  visibleKeys?: readonly string[];
  /** Buttons for the last cell of each row, such as Edit. */
  rowActions?: (row: T) => ReactNode;
  /** What is open under a row, over the whole width of the table; null for a closed one. */
  rowDetail?: (row: T) => ReactNode;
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
  /** Columns never hidden to fit a narrow card (besides the tick box, the row-link column, actions and unlabelled ones). */
  keepKeys?: readonly string[];
  /** Columns hidden first when the card is too narrow; the others go from the right (ScrollBox). */
  hideFirst?: readonly string[];
  /** The table's id for saved column choices: the widths a person drags are saved under it too. Without it they last for the visit only. */
  tableId?: string;
  /** Makes the column headers sort (the select column and columns with sortable: false excepted). */
  sort?: DataTableSort;
  /** A foot row of totals under the amount columns, by column key. */
  totals?: Readonly<Record<string, ReactNode>>;
  /** The label at the start of the foot row. */
  totalsLabel?: string;
}

export function DataTable<T>({
  columns: allColumns,
  rows,
  rowKey,
  rowHref,
  linkKey,
  visibleKeys,
  rowActions,
  rowDetail,
  emptyText = "Nothing here",
  emptyHint,
  emptyAction,
  scroll = true,
  columnWidths,
  keepKeys,
  hideFirst,
  tableId,
  sort,
  totals,
  totalsLabel = "Total",
}: DataTableProps<T>) {
  const columns = pickVisibleColumns(allColumns, visibleKeys);
  const span = columns.length + (rowActions ? 1 : 0);
  // The cell that carries the whole-row link is the linkKey column, else the first one that is not the tick box.
  const keyedIndex = columns.findIndex((column) => column.key === linkKey);
  const linkIndex = keyedIndex >= 0 ? keyedIndex : columns.findIndex((column) => column.key !== SELECT_COLUMN_KEY);
  // What ScrollBox may hide on a narrow card: never the tick box, the row's link, actions, unlabelled columns or a kept key.
  const fit = columns.map((column, index) => ({
    key: column.key,
    label: column.label,
    px: columnMinWidth(column.key, columnWidths, column),
    weight: columnWidths && !isFixedWidth(column.key, columnWidths) ? Number(columnWidths[column.key]) || 1 : undefined,
    keep: column.key === SELECT_COLUMN_KEY || index === linkIndex || column.key === "action" || column.key === "actions" || !column.label || keepKeys?.includes(column.key),
  }));
  const shown =
    sort?.current && !sort.presorted
      ? sortRows(rows, sort.current, (row, key) => {
          const column = columns.find((candidate) => candidate.key === key);
          return column?.sortValue ? column.sortValue(row) : (row as Record<string, unknown>)[key];
        })
      : rows;
  const table = (
    <table className={cx("t", columnWidths && "cols-fixed")}>
      {columnWidths ? <ColumnWidths columns={columns} widths={columnWidths} /> : null}
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={column.key}
              className={cx(columnClass(column), widthClass(column.key, columnWidths))}
              style={minWidthStyle(column.key, columnWidths)}
              title={columnWidths && column.key !== SELECT_COLUMN_KEY ? column.label : undefined}
              aria-sort={sort?.current?.key === column.key ? (sort.current.dir === "asc" ? "ascending" : "descending") : undefined}
              data-col={column.key}
            >
              {columnWidths && column.key === SELECT_COLUMN_KEY ? (
                <span className="sr-only">{column.label}</span>
              ) : sort && column.sortable !== false && column.key !== SELECT_COLUMN_KEY ? (
                <SortHeader label={column.label} columnKey={column.key} baseHref={sort.baseHref} current={sort.current} />
              ) : (
                column.label
              )}
            </th>
          ))}
          {rowActions ? <th className="num act fx">Action</th> : null}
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
          shown.map((row, index) => {
            const href = rowHref ? rowHref(row) : undefined;
            const detail = rowDetail?.(row);
            return (
              <Fragment key={rowKey ? rowKey(row, index) : String(index)}>
              <tr data-row-id={rowKey ? rowKey(row, index) : undefined} className={cx(href && "click")}>
                {columns.map((column, cellIndex) => {
                  const content = cellContent(row, column);
                  const sub = column.sub ? column.sub(row) : null;
                  const full = cellTitle(row, column, content, sub);
                  const own = cellTitle(row, column, content, null);
                  const body =
                    href && cellIndex === linkIndex ? (
                      <Link href={href} className="row-link" scroll={scroll}>
                        {content}
                      </Link>
                    ) : column.key === SELECT_COLUMN_KEY && content ? (
                      // The row's tick box gets a tap-size label on touch screens (touch.css); a row without one stays an empty cell.
                      <label className="tick-hit">{content}</label>
                    ) : (
                      content
                    );
                  return (
                    <td key={column.key} data-l={column.label} className={cx(columnClass(column), widthClass(column.key, columnWidths))} data-full={full} title={columnWidths && full && own && own.length > LONG_TEXT ? full : undefined} data-col={column.key}>
                      {sub ? (
                        <div className="cell-stack">
                          {columnWidths ? body : wrapCell(body)}
                          <div className="mut" title={typeof sub === "string" ? sub : undefined}>
                            {columnWidths ? sub : wrapCell(sub)}
                          </div>
                        </div>
                      ) : columnWidths ? (
                        body
                      ) : (
                        wrapCell(body)
                      )}
                    </td>
                  );
                })}
                {rowActions ? <td className="num act fx">{rowActions(row)}</td> : null}
              </tr>
              {detail ? (
                <tr className="t-detail">
                  <td colSpan={span}>{detail}</td>
                </tr>
              ) : null}
              </Fragment>
            );
          })
        )}
      </tbody>
      {totals && rows.length > 0 ? <TotalsRow columns={columns} totals={totals} label={totalsLabel} hasActions={rowActions !== undefined} /> : null}
    </table>
  );
  // Every table sits in a box that hides its least important columns when the card is too narrow for them all (ScrollBox).
  // An empty table still hides what does not fit (its headings alone can be too wide), but has nothing to name under it (quiet).
  return (
    <ScrollBox columns={fit} extraPx={rowActions ? ACTIONS_PX : 0} hideFirst={hideFirst} tableId={tableId} wrapping={!columnWidths} quiet={rows.length === 0}>
      {table}
    </ScrollBox>
  );
}
