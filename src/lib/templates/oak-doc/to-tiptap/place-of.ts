import type { Element } from "domhandler";
import { elementText } from "@/lib/templates/oak-doc/element-text";

const MAX = 70;

// Where something is, by the words that stand there: Near “The directors resolved…”. Null when nothing is written there.
export function placeOf(element: Element): string | null {
  const text = elementText(element).replace(/\s+/g, " ").trim();
  return text ? "Near “" + (text.length > MAX ? text.slice(0, MAX).replace(/[\uD800-\uDBFF]$/, "") + "…" : text) + "”" : null;
}
