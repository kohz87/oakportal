import { SELECT_COLUMN_KEY } from "./fixed-column-widths";
import type { ColumnWidthMap } from "./column-width-kind";

const REM = 16;
const SELECT_PX = 56;
const TEXT_PX = 120;
const NUMERIC_PX = 88;
const NOWRAP_PX = 112;

/**
 * The width in px a column needs. A fixed column (a rem width in the map, such as "7.5rem") holds that width; a text column
 * with a weight in the map, or none, gets a minimum that is smaller for numbers and for columns that must not wrap.
 */
export function columnMinWidth(
  key: string,
  widths: ColumnWidthMap | undefined,
  shape?: { numeric?: boolean; width?: "nowrap" | "grow" },
): number {
  if (key === SELECT_COLUMN_KEY) return SELECT_PX;
  const set = widths?.[key];
  if (typeof set === "string") return Number.parseFloat(set) * REM;
  if (typeof set === "number") return TEXT_PX;
  if (shape?.numeric) return NUMERIC_PX;
  if (shape?.width === "nowrap") return NOWRAP_PX;
  return TEXT_PX;
}
