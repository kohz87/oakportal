// Response table column widths from a stored record (Oakcloud parseFormResponseTableSettings). Each finite number is rounded
// and kept between 120 and 900; other values are dropped. The "__proto__" key is dropped.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

const MIN_WIDTH = 120;
const MAX_WIDTH = 900;

export function readColumnWidths(raw: unknown): Record<string, number> {
  const widths: Record<string, number> = {};
  for (const [key, value] of Object.entries(asJsonRecord(raw))) {
    if (key === "__proto__") continue;
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    widths[key] = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)));
  }
  return widths;
}
