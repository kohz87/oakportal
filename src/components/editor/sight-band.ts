// The part of the window in which the text of an editor can be read: under the toolbar that follows the page, above the bar with Publish.
export function sightBand(): { top: number; bottom: number } {
  const stuck = (selector: string, side: "top" | "bottom") => {
    const bar = document.querySelector<HTMLElement>(selector);
    if (!bar) return 0;
    const style = getComputedStyle(bar);
    return style.position === "sticky" ? (parseFloat(style[side]) || 0) + bar.offsetHeight : 0;
  };
  const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-h")) || 0;
  return { top: Math.max(head, stuck(".tpl-editor>.tpl-toolbar", "top")), bottom: window.innerHeight - stuck(".tpl-save-row.stuck,.tpl-zoom-row:not(:empty)", "bottom") };
}
