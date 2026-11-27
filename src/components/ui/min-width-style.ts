import type { CSSProperties } from "react";
import { isFixedWidth, type ColumnWidthMap } from "./column-width-kind";
import { SELECT_COLUMN_KEY, SELECT_WIDTH } from "./fixed-column-widths";

// The header cell of a fixed column carries its minimum width (the column then never shrinks below it).
export function minWidthStyle(key: string, widths: ColumnWidthMap | undefined): CSSProperties | undefined {
  if (!widths || !isFixedWidth(key, widths)) return undefined;
  return { minWidth: key === SELECT_COLUMN_KEY ? SELECT_WIDTH : String(widths[key]) };
}
