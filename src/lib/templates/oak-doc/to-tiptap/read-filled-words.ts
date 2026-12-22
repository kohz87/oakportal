import { isTag, isText, type ChildNode } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { isWordOn } from "./is-word-on";

const NOT_PRINTED = new Set(["w:del", "w:moveFrom", "w:sdtPr", "mc:Fallback", "w:rPr", "w:pPr"]);
const SPACE = new Set(["w:tab", "w:ptab", "w:br", "w:cr", "w:p", "w:tc"]);

// The text a filled Word document prints, in order, read straight from its XML; hidden text does not print. On purpose it shares nothing with the converter, so a word
// the converter loses is seen to be lost.
export function readFilledWords(xml: string): string {
  let text = "";
  const walk = (children: readonly ChildNode[]): void => {
    for (const child of children.filter(isTag)) {
      if (NOT_PRINTED.has(child.name) || (child.name === "w:r" && isWordOn(childNamed(childNamed(child, "w:rPr"), "w:vanish")))) continue;
      if (child.name === "w:t") text += decodeXmlText(child.children.filter(isText).map((one) => one.data).join(""));
      else if (child.name === "w:noBreakHyphen") text += "-";
      else walk(child.children);
      if (SPACE.has(child.name)) text += " ";
    }
  };
  walk(parseWordXml(xml).doc.children);
  return text;
}
