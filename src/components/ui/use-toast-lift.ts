import { useLayoutEffect, type RefObject } from "react";

const GAP = 8;
const BARS = ".floatbar,.tpl-save-row.stuck";

// Keeps the messages clear of the floating bar (FloatingBar) or the save bar of an editor: while one shows, --toast-lift on wrap is how far up from the foot of the window they have to stand. The bar is one to three
// lines high and moves up at the end of a page, so it is measured where it is. 0px where they are not in its way.
export function useToastLift(wrap: RefObject<HTMLElement | null>, showing: boolean): void {
  useLayoutEffect(() => {
    if (!showing) return;
    const place = () => {
      const [stand, bar] = [wrap.current, [...document.querySelectorAll(BARS)].at(-1)?.getBoundingClientRect()];
      if (!stand) return;
      stand.style.setProperty("--toast-lift", "0px");
      const own = stand.getBoundingClientRect();
      // On a short page the bar stands higher than they do.
      if (bar && bar.height > 0 && own.top < bar.bottom && own.bottom > bar.top) stand.style.setProperty("--toast-lift", Math.ceil(window.innerHeight - bar.top) + GAP + "px");
    };
    place();
    // The bar may come, go or grow with what the message is about.
    const watch = new ResizeObserver(place);
    watch.observe(document.body);
    if (wrap.current) watch.observe(wrap.current);
    for (const bar of document.querySelectorAll(BARS)) watch.observe(bar);
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      watch.disconnect();
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [wrap, showing]);
}
