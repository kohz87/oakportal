import { MONTHS } from "@/lib/time/format-constants";
import { singaporeParts } from "@/lib/time/singapore-parts";

// "3 Dec 26": the day, the short month and the last two digits of the year, in Singapore time. The list uses it for one-line dates.
export function shortDate(d: Date): string {
  const p = singaporeParts(d);
  return `${p.day} ${MONTHS[p.month - 1]} ${String(p.year % 100).padStart(2, "0")}`;
}
