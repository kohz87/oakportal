import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import type { WordStyle } from "./convert-types";
import { runMarks } from "./run-marks";
import { WORD_SPACING, wordSpacing, type WordSpacing } from "./word-spacing";

// The styles of a Word file by id, each with what it takes from the style it is based on: whether it is a heading (the editor has three
// levels), its bold, italic, underline and capitals, its font and size, its list, and its spacing over that of the file (spacing).
export function readWordStyles(xml: string | undefined, spacing: WordSpacing = WORD_SPACING): Map<string, WordStyle> {
  const styles = new Map<string, WordStyle>();
  if (!xml) return styles;
  const elements = new Map(findDescendants(parseWordXml(xml).doc, "w:style").map((style) => [style.attribs["w:styleId"] ?? "", style]));
  const read = (style: Element, seen: ReadonlySet<Element>): WordStyle => {
    const parent = elements.get(childNamed(style, "w:basedOn")?.attribs["w:val"] ?? "");
    const base = parent && !seen.has(parent) ? read(parent, new Set([...seen, parent])) : null;
    const properties = childNamed(style, "w:pPr");
    const name = childNamed(style, "w:name")?.attribs["w:val"] ?? "";
    const named = /^heading ([1-9])$/i.exec(name)?.[1] ?? (/^title$/i.test(name) ? "1" : undefined);
    const outline = childNamed(properties, "w:outlineLvl")?.attribs["w:val"];
    const level = named ? Number(named) : outline && Number(outline) < 9 ? Number(outline) + 1 : null;
    const numbers = childNamed(properties, "w:numPr");
    const list = childNamed(numbers, "w:numId")?.attribs["w:val"];
    return {
      heading: level ? Math.min(3, level) : (base?.heading ?? null),
      marks: runMarks(childNamed(style, "w:rPr"), base?.marks ?? new Set()),
      numbering: list ? { list, level: Number(childNamed(numbers, "w:ilvl")?.attribs["w:val"]) || 0 } : (base?.numbering ?? null),
      spacing: wordSpacing(properties, base?.spacing ?? spacing),
    };
  };
  for (const [id, style] of elements) styles.set(id, read(style, new Set([style])));
  return styles;
}
