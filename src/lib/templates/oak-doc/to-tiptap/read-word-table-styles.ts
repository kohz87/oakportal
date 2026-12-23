import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";

// What a table style says of a table: its own properties and those of the style it is based on, nearest first; and whether it sets some of its rows or columns apart with lines of
// their own.
export type WordTableStyle = { properties: Element[]; hasParts: boolean };

// The table styles of a Word file by id. "" is the one a table has that names none.
export function readWordTableStyles(xml: string | undefined): Map<string, WordTableStyle> {
  const found = new Map<string, WordTableStyle>();
  if (!xml) return found;
  const elements = new Map(findDescendants(parseWordXml(xml).doc, "w:style").filter((style) => style.attribs["w:type"] === "table").map((style) => [style.attribs["w:styleId"] ?? "", style]));
  const read = (id: string, seen: readonly string[]): WordTableStyle => {
    const style = elements.get(id);
    if (!style || seen.includes(id)) return { properties: [], hasParts: false };
    const base = read(childNamed(style, "w:basedOn")?.attribs["w:val"] ?? "", [...seen, id]);
    const own = childNamed(style, "w:tblPr");
    const parts = findDescendants(style, "w:tblStylePr").some((part) => ["w:tcBorders", "w:tblBorders"].some((name) => findDescendants(part, name).length > 0));
    return { properties: [...(own ? [own] : []), ...base.properties], hasParts: parts || base.hasParts };
  };
  for (const [id, style] of elements) {
    found.set(id, read(id, []));
    if (["1", "true", "on"].includes(style.attribs["w:default"] ?? "")) found.set("", read(id, []));
  }
  return found;
}
