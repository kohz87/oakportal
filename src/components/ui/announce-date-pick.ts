// Tells the form that a date was picked from the calendar, as the old browser date box did: a bubbling input and change event. The
// dialog's discard guard, the leave-page warning and the hiding of a server message all listen for them. It is sent from the box's
// hidden field (it has the field's name), or from the box's wrapper when there is none, and never from the visible text box: a
// date-and-time field listens to input there and would drop the day it just got. It waits one tick so the box has been redrawn
// with the new date first (an event sent earlier would make React read the old text back).
// React's own onChange ignores both of those (it listens to boxes a person can change, not to a hidden field or a span), so a card that
// listens with onChange on a parent would miss the pick: listed is the box's empty hidden list, whose change event React always passes on.
export function announceDatePick(hidden: EventTarget | null, wrapper: EventTarget, listed: EventTarget | null = null): void {
  const from = hidden ?? wrapper;
  setTimeout(() => {
    from.dispatchEvent(new Event("input", { bubbles: true }));
    from.dispatchEvent(new Event("change", { bubbles: true }));
    listed?.dispatchEvent(new Event("change", { bubbles: true }));
  }, 0);
}
