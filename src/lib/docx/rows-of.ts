import { isTag, type Element } from "domhandler";

// The tr elements of a table, whether or not they sit inside thead, tbody or tfoot.
export function rowsOf(el: Element): Element[] {
  return el.children.flatMap((child) => {
    if (!isTag(child)) return [];
    if (child.name === "tr") return [child];
    return child.name === "thead" || child.name === "tbody" || child.name === "tfoot" ? rowsOf(child) : [];
  });
}
