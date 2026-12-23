// Brings a box somebody is in out from under what stands over it: the page on top of the screen on a phone, and the bar at the foot. It moves as little as it can.
export function keepBoxClear(box: Element, page: Element | null): void {
  box.scrollIntoView({ block: "nearest" });
  const bar = document.querySelector(".floatbar,.tpl-save-row.stuck");
  const onTop = page !== null && getComputedStyle(page).position === "sticky";
  // Twice, because the page on top may still move up to its place while the screen scrolls.
  for (let turn = 0; turn < 2; turn += 1) {
    const top = (onTop ? page.getBoundingClientRect().bottom : 0) + 8;
    const bottom = (bar?.getBoundingClientRect().top ?? window.innerHeight) - 8;
    const at = box.getBoundingClientRect();
    if (at.top < top) window.scrollBy(0, at.top - top);
    else if (at.bottom > bottom) window.scrollBy(0, Math.min(at.bottom - bottom, at.top - top));
  }
}
