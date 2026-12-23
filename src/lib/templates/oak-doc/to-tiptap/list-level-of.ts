import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import type { Converter, WordNumberLevel, WordStyle } from "./convert-types";

// The list a Word paragraph names itself or its style names, its depth in it, and how that depth is written (undefined when the file does not say). Null for a paragraph in no list. direct: the paragraph names it
// itself, so that its lines stand where the list puts them and not where the style does.
export function listLevelOf(cx: Converter, properties: Element | undefined, style: WordStyle | undefined): { list: string; level: number; levels: readonly WordNumberLevel[]; pattern: WordNumberLevel | undefined; direct: boolean } | null {
  const own = childNamed(properties, "w:numPr");
  const named = childNamed(own, "w:numId")?.attribs["w:val"];
  const list = named ?? style?.numbering?.list;
  if (!list || list === "0") return null;
  const level = Math.min(8, Math.max(0, Number(childNamed(own, "w:ilvl")?.attribs["w:val"] ?? style?.numbering?.level ?? 0) || 0));
  const levels = cx.numbering.get(list) ?? [];
  return { list, level, levels, pattern: levels[level], direct: named !== undefined };
}
