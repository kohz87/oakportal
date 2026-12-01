import type { ReactNode } from "react";

export interface DataColumn<T> {
  key: keyof T & string;
  label: string;
  numeric?: boolean;
  /** "nowrap" keeps the cell on one line; "grow" gives the column the width the other columns leave. */
  width?: "nowrap" | "grow";
  render?: (row: T) => ReactNode;
  /** A muted second line under the cell, such as the UEN under a company name. */
  sub?: (row: T) => ReactNode;
  /** The full text for the hover title of a cell whose content is not plain text (a link, a name with a badge) and may be cut off. */
  title?: (row: T) => string | null | undefined;
  /** false keeps the header from sorting when the table has a sort (the select column never sorts). */
  sortable?: boolean;
  /** What the column sorts on when that is not the cell's own value (a date shown as text, a name inside a pill). */
  sortValue?: (row: T) => unknown;
}
