let holds = 0;

// While a dialog or panel is open the page behind it does not scroll, so only the panel has a scrollbar (no scroll area inside another).
// Counted, because panels can open on top of each other. Returns the function that lets go.
export function lockPageScroll(): () => void {
  holds += 1;
  document.documentElement.classList.add("overlay-open");
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
    if (holds === 0) document.documentElement.classList.remove("overlay-open");
  };
}
