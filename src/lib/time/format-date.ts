import { MONTHS } from "./format-constants";
import { singaporeParts } from "./singapore-parts";

// "25 Nov 2026"
export function formatDate(d: Date): string {
  const p = singaporeParts(d);
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}
