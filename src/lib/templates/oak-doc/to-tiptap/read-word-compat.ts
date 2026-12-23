import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { PRINTED_TAB_STEP } from "./printed-tab-step";
import { isWordOn } from "./is-word-on";

// How a Word file is to be laid out, from its settings. addsSpaces: the space under a paragraph and the one above the next are added up, in a file that asks for it or has no settings; otherwise the larger one counts, as on a
// page. insideIndent: the place of a table is that of its text, as before Word 2013, and not that of its edge. squeezes: justified lines take one more
// word when their spaces need not get much narrower for it, as since Word 2013.
// tabStep: how far apart the usual tab stops are, half an inch unless the file says otherwise or has no settings (printed-tab-step.ts).
export function readWordCompat(xml: string | undefined): { addsSpaces: boolean; insideIndent: boolean; squeezes: boolean; tabStep: number } {
  if (!xml) return { addsSpaces: true, insideIndent: true, squeezes: false, tabStep: PRINTED_TAB_STEP };
  const { doc } = parseWordXml(xml);
  const mode = Number(findDescendants(doc, "w:compatSetting").find((one) => one.attribs["w:name"] === "compatibilityMode")?.attribs["w:val"] ?? 0);
  return { addsSpaces: isWordOn(findDescendants(doc, "w:doNotUseHTMLParagraphAutoSpacing")[0]), insideIndent: mode < 15, squeezes: mode >= 15, tabStep: Number(findDescendants(doc, "w:defaultTabStop")[0]?.attribs["w:val"] ?? 720) };
}
