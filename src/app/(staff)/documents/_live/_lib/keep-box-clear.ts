// Brings a box somebody is in out from under what stands over it: the bar on top of the screen and the bar at the foot. The page moves as little as it can.
export function keepBoxClear(box: Element): void {
  box.scrollIntoView({ block: "nearest" });
  const bar = document.querySelector(".floatbar,.tpl-save-row.stuck");
  const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-h")) || 0) + 8;
  const bottom = (bar?.getBoundingClientRect().top ?? window.innerHeight) - 8;
  const at = box.getBoundingClientRect();
  if (at.top < top) window.scrollBy(0, at.top - top);
  else if (at.bottom > bottom) window.scrollBy(0, Math.min(at.bottom - bottom, at.top - top));
}
