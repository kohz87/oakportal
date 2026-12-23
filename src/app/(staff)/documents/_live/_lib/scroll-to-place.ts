// Brings a place of the page into view when it is out of sight, moving as little as it can: the page itself where it scrolls in a small window of its own (on a
// phone), else the screen.
export function scrollToPlace(place: Element | null, smooth = false): void {
  if (!place) return;
  const pane = place.closest<HTMLElement>("[data-page-pane]");
  const own = pane !== null && pane.scrollHeight > pane.clientHeight + 4 && getComputedStyle(pane).overflowY === "auto" ? pane : null;
  const view = own ? own.getBoundingClientRect() : { top: 90, bottom: window.innerHeight - 90 };
  const at = place.getBoundingClientRect();
  if (at.top >= view.top + 20 && at.bottom <= view.bottom - 20) return;
  (own ?? window).scrollBy({ top: at.top - view.top - (view.bottom - view.top) * 0.35, behavior: smooth && !window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "smooth" : "auto" });
}
