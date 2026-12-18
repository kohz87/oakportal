// Shared numbers and labels for the calendar panel (DateCalendar and its parts). Sizes are CSS pixels; the popover is placed by
// calendarPopoverPosition, which keeps it 16px inside the screen and 4px from the box.
export const CALENDAR_WIDTH = 332; // seven 44px days (308) plus the 24px padding
export const CALENDAR_MIN_HEIGHT = 200; // below this the popover stops shrinking: the focused day must stay in view
export const CALENDAR_HEIGHT = 426;
export const CALENDAR_GAP = 4;
export const CALENDAR_MARGIN = 16;

export const CALENDAR_FIRST_YEAR = 1900;
export const CALENDAR_LAST_YEAR = 2100;

export const MONTH_LABELS: readonly string[] = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Sunday first, as Oakcloud's calendar shows it.
export const WEEKDAY_LABELS: readonly string[] = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
