import { isTag, isText, type Element } from "domhandler";

// The plain text inside an element, tags removed.
export function textOf(el: Element): string {
  return el.children.map((child) => (isText(child) ? child.data : isTag(child) ? textOf(child) : "")).join("");
}
