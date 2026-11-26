import { pad2 } from "@/lib/time/pad-2";
import { singaporeParts } from "@/lib/time/singapore-parts";

// The calendar day of a moment in Singapore, as YYYY-MM-DD (the form the extraction and the field values use).
export function singaporeDayKey(date: Date): string {
  const parts = singaporeParts(date);
  return parts.year + "-" + pad2(parts.month) + "-" + pad2(parts.day);
}
