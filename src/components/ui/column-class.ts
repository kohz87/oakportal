import { cx } from "./cx";
import type { DataColumn } from "./data-table-types";

// Class names for a column's header and cells: "num" for numbers, "w-nowrap" / "w-grow" for the width choice.
export function columnClass<T>(column: DataColumn<T>): string | undefined {
  return cx(column.numeric && "num", column.width && "w-" + column.width) || undefined;
}
