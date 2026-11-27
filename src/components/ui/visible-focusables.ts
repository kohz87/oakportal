const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), details > summary:first-of-type, [contenteditable]:not([contenteditable="false"]), audio[controls], video[controls]';

// The elements inside root that can take focus now. Fields inside a closed <details> are in the DOM but cannot be focused,
// so they are left out (checkVisibility sees them as hidden; the rect test is the fallback for older browsers).
export function visibleFocusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) =>
    typeof el.checkVisibility === "function" ? el.checkVisibility() : el.getClientRects().length > 0,
  );
}
