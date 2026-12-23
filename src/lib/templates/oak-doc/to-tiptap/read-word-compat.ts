import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { isWordOn } from "./is-word-on";

// How a Word file is to be laid out, from its settings. addsSpaces: the space under a paragraph and the one above the next are added up; otherwise the larger one counts, as on a
// page. insideIndent: the place of a table is that of its text, as before Word 2013, and not that of its edge.
export function readWordCompat(xml: string | undefined): { addsSpaces: boolean; insideIndent: boolean } {
  if (!xml) return { addsSpaces: true, insideIndent: true };
  const { doc } = parseWordXml(xml);
  const mode = Number(findDescendants(doc, "w:compatSetting").find((one) => one.attribs["w:name"] === "compatibilityMode")?.attribs["w:val"] ?? 0);
  return { addsSpaces: mode === 0 || isWordOn(findDescendants(doc, "w:doNotUseHTMLParagraphAutoSpacing")[0]), insideIndent: mode < 15 };
}
