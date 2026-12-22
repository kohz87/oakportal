import type { Element } from "domhandler";

// True for a block that may not be split over two pages, such as a signature block.
export function keepsTogether(el: Element): boolean {
  return /(^|;)\s*(page-)?break-inside:\s*avoid/i.test(el.attribs.style ?? "");
}
