import type { Element } from "domhandler";

// Whether a Word on/off property (w:b, w:caps, w:pageBreakBefore) is on: there, and not set to "0", "false" or "none".
export function isWordOn(property: Element | undefined): boolean {
  return property !== undefined && !["0", "false", "off", "none"].includes(property.attribs["w:val"] ?? "");
}
