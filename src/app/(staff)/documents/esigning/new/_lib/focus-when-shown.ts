// Scrolls to and focuses an element once the next step has drawn it. It looks again on the next frame, up to a set number of tries.
export function focusWhenShown(
  id: string,
  find: (id: string) => HTMLElement | null = (value) => document.getElementById(value),
  later: (run: () => void) => void = (run) => void requestAnimationFrame(run),
  tries = 30,
): void {
  later(() => {
    const element = find(id);
    if (element) {
      if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
      element.scrollIntoView({ block: "center" });
      element.focus({ preventScroll: true });
      return;
    }
    if (tries > 1) focusWhenShown(id, find, later, tries - 1);
  });
}
