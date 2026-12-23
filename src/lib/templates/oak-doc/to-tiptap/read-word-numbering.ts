import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import type { WordNumberLevel } from "./convert-types";

// The automatic lists of a Word file by number: how each depth is written ("decimal", "bullet") where it starts, and what it is
// counted with.
export function readWordNumbering(xml: string | undefined): Map<string, WordNumberLevel[]> {
  const lists = new Map<string, WordNumberLevel[]>();
  if (!xml) return lists;
  const { doc } = parseWordXml(xml);
  const patterns = new Map(findDescendants(doc, "w:abstractNum").map((one) => [one.attribs["w:abstractNumId"] ?? "", one]));
  for (const list of findDescendants(doc, "w:num")) {
    const named = patterns.get(childNamed(list, "w:abstractNumId")?.attribs["w:val"] ?? "");
    // A list made with a list style has no levels of its own: they are in the definition of that style.
    const style = childNamed(named, "w:numStyleLink")?.attribs["w:val"];
    const pattern = (style && [...patterns.values()].find((one) => childNamed(one, "w:styleLink")?.attribs["w:val"] === style)) || named;
    const counter = pattern?.attribs["w:abstractNumId"] ?? "";
    const levels: WordNumberLevel[] = [];
    for (const level of pattern ? findDescendants(pattern, "w:lvl") : []) {
      const depth = Number(level.attribs["w:ilvl"]);
      const override = findDescendants(list, "w:lvlOverride").find((one) => Number(one.attribs["w:ilvl"]) === depth);
      // A list can write one of its depths anew.
      const own = childNamed(override, "w:lvl") ?? level;
      const value = (name: string) => childNamed(own, name)?.attribs["w:val"];
      const again = childNamed(override, "w:startOverride")?.attribs["w:val"];
      const start = again ?? value("w:start") ?? "1";
      if (Number.isInteger(depth) && depth >= 0 && depth < 9) levels[depth] = { format: value("w:numFmt") ?? "decimal", text: value("w:lvlText") ?? "", start: Number(start) || 1, counter, restart: again !== undefined, properties: childNamed(own, "w:pPr"), after: childNamed(own, "w:suff")?.attribs["w:val"] ?? "tab", align: childNamed(own, "w:lvlJc")?.attribs["w:val"] ?? "left" };
    }
    lists.set(list.attribs["w:numId"] ?? "", levels);
  }
  return lists;
}
