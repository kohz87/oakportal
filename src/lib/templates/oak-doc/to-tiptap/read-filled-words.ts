import { isTag, isText, type ChildNode, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { isWordOn } from "./is-word-on";
import { readWordCapitals } from "./read-word-capitals";

const NOT_PRINTED = new Set(["w:del", "w:moveFrom", "w:sdtPr", "mc:Fallback", "w:rPr", "w:pPr"]);
const SPACE = new Set(["w:tab", "w:ptab", "w:br", "w:cr", "w:p", "w:tc"]);

// The text a filled Word document prints, in order, read straight from its XML, in capitals where Word prints capitals; hidden text does not print. On purpose it shares nothing with the converter, so a word
// the converter loses is seen to be lost.
export function readFilledWords(xml: string, stylesXml?: string): string {
  const inCapitals = readWordCapitals(stylesXml);
  let text = "";
  const walk = (children: readonly ChildNode[], paragraph: Element | null, capitals: boolean): void => {
    for (const child of children.filter(isTag)) {
      if (NOT_PRINTED.has(child.name) || (child.name === "w:r" && isWordOn(childNamed(childNamed(child, "w:rPr"), "w:vanish")))) continue;
      if (child.name === "w:t") {
        const words = decodeXmlText(child.children.filter(isText).map((one) => one.data).join(""));
        text += capitals ? words.toLocaleUpperCase("en-SG") : words;
      } else if (child.name === "w:noBreakHyphen") text += "-";
      else if (child.name === "w:p") walk(child.children, child, false);
      else walk(child.children, paragraph, child.name === "w:r" ? inCapitals(paragraph, child) : capitals);
      if (SPACE.has(child.name)) text += " ";
    }
  };
  walk(parseWordXml(xml).doc.children, null, false);
  return text;
}
