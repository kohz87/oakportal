import { clearOfMark } from "./clear-of-mark";

const EDGE = 8;

// For the ref of a menu that opens under its button: moves it up as far as it has to so that all of it is in the window, also while a group in it opens and while the page scrolls, and aside when it would lie over the place in the text it is opened for (insert-marker.ts). Only a menu that is higher than the
// window scrolls by itself (max-height in its styles).
export function keepMenuInWindow(menu: HTMLElement | null): (() => void) | undefined {
  if (!menu) return undefined;
  const settle = () => {
    menu.style.marginTop = "0px";
    menu.style.translate = "none";
    const { top, bottom, left, right } = menu.getBoundingClientRect();
    const mark = document.querySelector(".tpl-insert-mark,.tpl-insert-over")?.getBoundingClientRect();
    if (mark) menu.style.translate = clearOfMark({ left, right, top }, mark, document.documentElement.clientWidth) + "px";
    menu.style.marginTop = -Math.max(0, Math.min(bottom - (window.innerHeight - EDGE), top - EDGE)) + "px";
  };
  settle();
  const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(settle);
  sizes?.observe(menu);
  window.addEventListener("resize", settle);
  window.addEventListener("scroll", settle, { passive: true });
  return () => {
    sizes?.disconnect();
    window.removeEventListener("resize", settle);
    window.removeEventListener("scroll", settle);
  };
}
