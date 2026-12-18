type Pressed = { closest: (selector: string) => unknown };

// Whether a press landed inside an open date calendar. The calendar is drawn under <body>, outside the popover or menu that holds
// its date box, so a popover that closes on a press "outside" itself (useDismiss) must not count it as outside. Takes anything
// with closest() so it can be checked without a page.
export function insideOpenCalendar(target: Pressed | null): boolean {
  return target !== null && typeof target.closest === "function" && target.closest("[data-keeps-parent-open]") !== null;
}
