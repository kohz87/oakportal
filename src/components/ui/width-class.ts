import { isFixedWidth, type ColumnWidthMap } from "./column-width-kind";

// "fx" marks a fixed column, "tx" a text column that clips; a table without column widths carries neither.
export function widthClass(key: string, widths: ColumnWidthMap | undefined): string | undefined {
  if (!widths) return undefined;
  return isFixedWidth(key, widths) ? "fx" : "tx";
}
