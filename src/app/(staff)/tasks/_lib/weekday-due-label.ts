const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

// A due date with its weekday, "Thu 26 Nov 2026". Due dates are date-only values stored as UTC midnight (contract 7).
export function weekdayDueLabel(due: Date): string {
  return (
    WEEKDAYS[due.getUTCDay()] + " " + String(due.getUTCDate()) + " " + MONTHS[due.getUTCMonth()] + " " + String(due.getUTCFullYear())
  );
}
