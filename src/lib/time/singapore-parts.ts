import { PARTS_FORMAT } from "./format-constants";
import type { SgParts } from "./format-types";

// Calendar and clock fields of a moment, as seen in Singapore.
export function singaporeParts(d: Date): SgParts {
  const found: Record<string, number> = {};
  for (const part of PARTS_FORMAT.formatToParts(d)) {
    if (part.type !== "literal") found[part.type] = Number(part.value);
  }
  return {
    year: found.year,
    month: found.month,
    day: found.day,
    hour: found.hour,
    minute: found.minute,
  };
}
