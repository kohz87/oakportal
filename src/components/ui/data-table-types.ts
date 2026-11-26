import type { ReactNode } from "react";

export interface DataColumn<T> {
  key: keyof T & string;
  label: string;
  numeric?: boolean;
  render?: (row: T) => ReactNode;
}
