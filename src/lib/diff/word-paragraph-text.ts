import { isTag, isText, type Element } from "domhandler";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";

// What a paragraph's own properties hold is not text, and the fallback of a drawing repeats its words.
const SKIPPED = ["w:pPr", "w:rPr", "mc:Fallback"];

// The words of one Word paragraph as a person reads them: a tab is a space and a line break a new line. Deleted (tracked) text is left out.
export function wordParagraphText(paragraph: Element): string {
  let text = "";
  const walk = (element: Element) => {
    for (const node of element.children) {
      if (!isTag(node) || SKIPPED.includes(node.name)) continue;
      if (node.name === "w:t") text += decodeXmlText(node.children.filter(isText).map((part) => part.data).join(""));
      else if (node.name === "w:tab") text += " ";
      else if (node.name === "w:br" || node.name === "w:cr") text += "\n";
      else walk(node);
    }
  };
  walk(paragraph);
  return text.trim();
}
