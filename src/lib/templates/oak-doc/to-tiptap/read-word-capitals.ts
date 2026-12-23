import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { isWordOn } from "./is-word-on";

const CAPITALS = ["w:caps", "w:smallCaps"];

// Whether a run of a Word file prints in capitals (small ones too), whatever way it is typed: by its own setting, else its character style, else the style of its
// paragraph. Read from the file by itself, not through the converter's styles, so capitals the converter loses are seen to be lost.
export function readWordCapitals(stylesXml: string | undefined): (paragraph: Element | null, run: Element) => boolean {
  const styles = new Map<string, Element>();
  let usual = "";
  for (const style of stylesXml ? findDescendants(parseWordXml(stylesXml).doc, "w:style") : []) {
    const id = style.attribs["w:styleId"] ?? "";
    styles.set(id, style);
    if (style.attribs["w:type"] === "paragraph" && ["1", "true", "on"].includes(style.attribs["w:default"] ?? "")) usual = id;
  }
  // Null when nothing is said, so that the next place is asked.
  const says = (properties: Element | undefined): boolean | null => {
    const found = CAPITALS.flatMap((name) => childNamed(properties, name) ?? []);
    return found.length === 0 ? null : found.some(isWordOn);
  };
  const styleSays = (id: string, seen: readonly string[] = []): boolean | null => {
    const style = styles.get(id);
    if (!style || seen.includes(id)) return null;
    return says(childNamed(style, "w:rPr")) ?? styleSays(childNamed(style, "w:basedOn")?.attribs["w:val"] ?? "", [...seen, id]);
  };
  return (paragraph, run) => {
    const own = childNamed(run, "w:rPr");
    const named = childNamed(childNamed(paragraph ?? undefined, "w:pPr"), "w:pStyle")?.attribs["w:val"] ?? usual;
    return says(own) ?? styleSays(childNamed(own, "w:rStyle")?.attribs["w:val"] ?? "") ?? styleSays(named) ?? false;
  };
}
