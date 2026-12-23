import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";

// What a table style says of a table: its own properties and those of the style it is based on, nearest first; and which of its rows and columns it sets apart ("firstRow", "band1Horz"; "wholeTable" for a look of
// all its words or cells), in any way.
export type WordTableStyle = { properties: Element[]; parts: ReadonlySet<string> };

// The table styles of a Word file by id. "" is the one a table has that names none.
export function readWordTableStyles(xml: string | undefined): Map<string, WordTableStyle> {
  const found = new Map<string, WordTableStyle>();
  if (!xml) return found;
  const elements = new Map(findDescendants(parseWordXml(xml).doc, "w:style").filter((style) => style.attribs["w:type"] === "table").map((style) => [style.attribs["w:styleId"] ?? "", style]));
  const read = (id: string, seen: readonly string[]): WordTableStyle => {
    const style = elements.get(id);
    if (!style || seen.includes(id)) return { properties: [], parts: new Set() };
    const base = read(childNamed(style, "w:basedOn")?.attribs["w:val"] ?? "", [...seen, id]);
    const own = childNamed(style, "w:tblPr");
    const holders = ["w:tcPr", "w:rPr", "w:pPr", "w:trPr", "w:tblPr"];
    const says = (holder: Element, names: readonly string[]) => names.some((name) => (childNamed(holder, name)?.children ?? []).some(isTag));
    const apart = findDescendants(style, "w:tblStylePr").filter((part) => says(part, holders)).map((part) => part.attribs["w:type"] ?? "wholeTable");
    // The space of its paragraphs is read with the other styles (read-word-styles.ts); anything else it says of them is not.
    const places = (childNamed(style, "w:pPr")?.children ?? []).some((child) => isTag(child) && child.name !== "w:spacing");
    const whole = places || says(style, ["w:tcPr", "w:rPr"]) ? ["wholeTable"] : [];
    return { properties: [...(own ? [own] : []), ...base.properties], parts: new Set([...apart, ...whole, ...base.parts]) };
  };
  for (const [id, style] of elements) {
    found.set(id, read(id, []));
    if (["1", "true", "on"].includes(style.attribs["w:default"] ?? "")) found.set("", read(id, []));
  }
  return found;
}
