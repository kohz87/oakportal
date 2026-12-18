// Calls onEscape when Escape is pressed, before any dialog or panel listener sees it. The listener is in the capture phase and
// stops the event, so the dialog's own Escape handler (a later listener on document) does not also close the dialog. Returns
// the function that removes the listener.
export function watchCalendarEscape(
  target: Pick<EventTarget, "addEventListener" | "removeEventListener">,
  onEscape: () => void,
): () => void {
  const listener = (event: Event) => {
    if ((event as KeyboardEvent).key !== "Escape") return;
    event.stopImmediatePropagation();
    onEscape();
  };
  // The capture flag is given as an options object on both calls: Node's EventTarget does not remove a listener added with a
  // boolean flag, and the options form means the same thing in browsers.
  const options = { capture: true };
  target.addEventListener("keydown", listener, options);
  return () => target.removeEventListener("keydown", listener, options);
}
