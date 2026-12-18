import { pad2 } from "@/lib/time/pad-2";

// True when at least one day of the month lies between min and max. The month may be 0 or 13: it rolls into the neighbouring
// year, so the caller can ask about "the previous month" as month - 1.
export function calendarMonthAllowed(year: number, month: number, min?: string, max?: string): boolean {
  const monthIndex = year * 12 + month - 1;
  const shownYear = Math.floor(monthIndex / 12);
  const shownMonth = monthIndex - shownYear * 12 + 1;
  const first = String(shownYear).padStart(4, "0") + "-" + pad2(shownMonth) + "-01";
  const last = String(shownYear).padStart(4, "0") + "-" + pad2(shownMonth) + "-" + pad2(new Date(Date.UTC(shownYear, shownMonth, 0)).getUTCDate());
  return (!min || last >= min) && (!max || first <= max);
}
