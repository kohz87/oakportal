export type CalendarKeyAction = "open-and-focus" | "focus-grid" | "close" | "commit" | null;

// What a key pressed in the date text box does to the calendar. Enter commits the typed date (written in full, the parent told)
// and still submits the form. Everything else is left alone:
// Escape is handled by watchCalendarEscape, and the letters and ArrowLeft and ArrowRight move the caret.
export function calendarKeyAction(key: string, altKey: boolean, open: boolean): CalendarKeyAction {
  if (key === "Enter") return "commit";
  if (key === "ArrowDown") return open ? "focus-grid" : "open-and-focus";
  if (key === "ArrowUp" && altKey && open) return "close";
  return null;
}
