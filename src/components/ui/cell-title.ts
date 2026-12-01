import type { ReactNode } from "react";
import type { DataColumn } from "./data-table-types";

// The hover text of a cell: the full text when the cell can be cut off. Plain text and numbers are their own title; any other
// content (a link, a pill) needs the column's title function. The second line (sub) is added under it.
export function cellTitle<T>(row: T, column: DataColumn<T>, content: ReactNode, sub: ReactNode): string | undefined {
  const own = column.title ? column.title(row) : typeof content === "string" || typeof content === "number" ? String(content) : undefined;
  const second = typeof sub === "string" || typeof sub === "number" ? String(sub) : undefined;
  return [own, second].filter((part) => part).join("\n") || undefined;
}
