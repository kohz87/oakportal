import type { ReactNode } from "react";
import type { DataColumn } from "./data-table-types";

const EMPTY_CELL = "—";

export function cellContent<T>(row: T, column: DataColumn<T>): ReactNode {
  if (column.render) return column.render(row);
  const value: unknown = row[column.key];
  if (value === null || value === undefined || value === "") return EMPTY_CELL;
  return value as ReactNode;
}
