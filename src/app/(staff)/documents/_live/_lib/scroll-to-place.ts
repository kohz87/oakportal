const EDGE = 110;
const GAP = 24;

// Brings a place of the page into view when it is out of sight. One that is not drawn (on a phone the paper is hidden while its questions show) has nowhere to go to, so nothing moves. keep: the box somebody is in, which never leaves the screen for it: where both do not fit, the screen stays as it is.
export function scrollToPlace(place: Element | null, smooth = false, keep: Element | null = null): void {
  if (!place || place.getClientRects().length === 0) return;
  // The bar at the foot is as high as what it says.
  const foot = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--foot-h")) || 0;
  const [top, bottom] = [EDGE, window.innerHeight - Math.max(EDGE, foot + GAP)];
  const at = place.getBoundingClientRect();
  if (at.top >= top && at.bottom <= bottom) return;
  let by = at.top - top - (bottom - top) * 0.35;
  if (keep) {
    const box = keep.getBoundingClientRect();
    by = Math.min(Math.max(by, box.bottom - bottom), box.top - top);
    if (at.top - by < top || at.bottom - by > bottom) return;
  }
  window.scrollBy({ top: by, behavior: smooth && !window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "smooth" : "auto" });
}
