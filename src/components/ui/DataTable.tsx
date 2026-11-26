import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

export interface DataColumn<T> {
  key: keyof T & string;
  label: string;
  numeric?: boolean;
  render?: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey?: (row: T, index: number) => string;
  rowHref?: (row: T) => string;
  emptyText?: string;
  emptyHint?: string;
}

const EMPTY_CELL = "—";

function cellContent<T>(row: T, column: DataColumn<T>): ReactNode {
  if (column.render) return column.render(row);
  const value: unknown = row[column.key];
  if (value === null || value === undefined || value === "") return EMPTY_CELL;
  return value as ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  emptyText = "Nothing here",
  emptyHint,
}: DataTableProps<T>) {
  return (
    <table className="t">
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key} className={cx(column.numeric && "num")}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={columns.length}>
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
                    <td key={column.key} data-l={column.label} className={cx(column.numeric && "num")}>
                      {href && cellIndex === 0 ? <Link href={href}>{content}</Link> : content}
                    </td>
                  );
                })}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}
