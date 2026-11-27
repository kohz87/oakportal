// Where focus goes after an item was picked from a More menu (the menu closes and removes the focused item).
// A tab button: the strip's now-active tab, or the More button. A link: the new page's main heading once the address changes
// (or the More button if it does not).
export function focusAfterMore(strip: HTMLElement | null, picked: HTMLElement | null, fallback: HTMLElement | null): void {
  const toFallback = () => fallback?.focus();
  if (picked?.closest("a")) {
    const from = location.pathname + location.search;
    const started = performance.now();
    const wait = () => {
      if (location.pathname + location.search !== from) {
        // Give the new page a frame to render its heading.
        requestAnimationFrame(() => {
          const heading = document.querySelector<HTMLElement>("main h1");
          if (!heading) return toFallback();
          if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
          heading.focus();
        });
      } else if (performance.now() - started < 1500) requestAnimationFrame(wait);
      else toFallback();
    };
    requestAnimationFrame(wait);
    return;
  }
  // The strip re-measures after the click, so look for the active tab a frame later.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const tab = strip?.querySelector<HTMLElement>(":scope .pn-i:not([data-off]) [aria-selected='true']");
      (tab ?? fallback)?.focus();
    }),
  );
}
