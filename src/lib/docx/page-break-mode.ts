import type { Element } from "domhandler";

// Whether an element asks for a new page before or after it (CSS page-break or break styles, or a page-break class).
export function pageBreakMode(el: Element): "before" | "after" | null {
  const style = (el.attribs.style ?? "").toLowerCase().replace(/\s+/g, "");
  if (/(page-)?break-before:(always|page)/.test(style) || /(^|\s)page-?break(\s|$)/i.test(el.attribs.class ?? "")) return "before";
  if (/(page-)?break-after:(always|page)/.test(style)) return "after";
  return null;
}
