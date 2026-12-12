const HANDS_ON = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

// Focuses the wrong field and keeps it in the middle of the screen while the pages above are still being drawn, until the
// signer does something. It watches the column that holds the pages, not the body: the body is one screen high whatever
// its content. Returns a function that stops watching.
export function showProblemField(target: HTMLElement, form: HTMLElement): () => void {
  target.focus({ preventScroll: true });
  const show = () => target.scrollIntoView({ block: "center" });
  show();
  const observer = new ResizeObserver(show);
  observer.observe(form.parentElement ?? form);
  const stop = () => {
    observer.disconnect();
    for (const name of HANDS_ON) window.removeEventListener(name, stop);
  };
  for (const name of HANDS_ON) window.addEventListener(name, stop, { passive: true });
  return stop;
}
