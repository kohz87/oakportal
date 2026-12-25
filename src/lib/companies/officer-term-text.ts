import { dateText } from "@/lib/labels/date-text";

// An officer's time in office as the register shows it: "12 Feb 2016", "Starts 28 Feb 2027", "12 Feb 2016 · Leaves 31 Mar 2027" or "12 Feb 2016 · ended
// 1 Dec 2026". The dates are as get-company.ts gives them; day is in the stored date-only form (sgToday()).
export function officerTermText(officer: { isCurrent: boolean; appointmentDate: Date | string | null; cessationDate: Date | string | null }, day: Date): string {
  const [from, to] = [officer.appointmentDate, officer.cessationDate].map((value) => (value === null ? null : new Date(value)));
  const start = from && from > day ? "Starts " + dateText(from) : dateText(from);
  if (to) return start + (to > day ? " · Leaves " : " · ended ") + dateText(to);
  return officer.isCurrent || (from && from > day) ? start : start + " · ended Not set";
}
