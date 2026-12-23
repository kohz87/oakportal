import type { Element } from "domhandler";

// Whether a shading of Word (w:shd) puts a colour or a pattern behind something. White is no colour.
export function isShaded({ attribs }: Element): boolean {
  const pattern = attribs["w:val"] ?? "clear";
  return !["auto", "ffffff", ""].includes((attribs["w:fill"] ?? "").toLowerCase()) || !["clear", "nil"].includes(pattern);
}
