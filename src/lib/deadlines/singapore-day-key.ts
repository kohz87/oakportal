import { pad2 } from "@/lib/time/pad-2";
import { singaporeParts } from "@/lib/time/singapore-parts";

// The Singapore calendar day of a moment, as "YYYY-MM-DD".
export function singaporeDayKey(d: Date): string {
  const p = singaporeParts(d);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}
