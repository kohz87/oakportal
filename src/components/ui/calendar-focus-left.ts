type Area = { contains: (node: Node) => boolean } | null;

// Whether focus has left the calendar and its date box: it is on nothing, on the page body, or on something outside both. Asked one
// tick after a blur, when the browser has settled where focus went (a calendar button that was redrawn hands focus on first).
export function calendarFocusLeft(active: Node | null, calendar: Area, box: Area): boolean {
  if (active === null || calendar === null) return false;
  return !calendar.contains(active) && !(box?.contains(active) ?? false);
}
