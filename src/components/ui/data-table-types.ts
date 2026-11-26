import type { ReactNode } from "react";

export interface DataColumn<T> {
  key: keyof T & string;
  label: string;
  numeric?: boolean;
  /** "nowrap" keeps the cell on one line; "grow" gives the column the width the other columns leave. */
  width?: "nowrap" | "grow";
  render?: (row: T) => ReactNode;
}
