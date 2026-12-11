import { shiftDayKey } from "@/lib/deadlines/shift-day-key";

// How far ahead an agreement's renewal counts as "renewing soon".
export const RENEWING_SOON_DAYS = 60;

// Whether a renewal day falls from today to 60 days ahead. All values are "YYYY-MM-DD" days, so they compare as text.
// A term that has already run out is not "soon".
export function isRenewingSoon(renewalDate: string | null, today: string): boolean {
  return renewalDate !== null && renewalDate >= today && renewalDate <= shiftDayKey(today, RENEWING_SOON_DAYS);
}
