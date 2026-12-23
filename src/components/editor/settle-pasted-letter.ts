import serialise from "dom-serializer";
import { isTag, isText, Element, type ChildNode } from "domhandler";
import { parseDocument } from "htmlparser2";
import { fontKeyOf } from "@/lib/templates/letter/font-key-of";
import { DOCUMENT_FONTS, MAX_SIZE_PT, MIN_SIZE_PT } from "@/lib/templates/letter/document-fonts";
import { nearestLetterSize } from "@/lib/templates/letter/nearest-letter-size";
import { sizeInPoints } from "@/lib/templates/letter/size-in-points";

const RAW = { decodeEntities: false, encodeEntities: false } as const;
const HOLDERS = ["p", "div", "li", "td", "th", "h1", "h2", "h3", "h4", "h5", "h6"];
const BLOCKS = [...HOLDERS, "ul", "ol", "table", "tbody", "thead", "tr", "blockquote", "pre", "hr"];

// Pasted HTML with the fonts and sizes we have, as the editor reads them, and no others: the words then take the look of the place they are put in.
// Word writes the look of ordinary text beside the text, as a rule for a class of paragraph, and other programs write it on the
// paragraph; the editor reads it on the words only, so it is put there.
export function settlePastedLetter(html: string): string {
  if (!/font/i.test(html)) return html;
  const doc = parseDocument(html, RAW);
  const letterOf = (css: string): string => {
    const value = (name: string) => [...css.matchAll(new RegExp("(?:^|[;{\\s])" + name + "\\s*:([^;}]+)", "gi"))].at(-1)?.[1] ?? "";
    const key = fontKeyOf(value("font-family"));
    const pt = sizeInPoints(value("font-size"));
    return [key ? "font-family:" + DOCUMENT_FONTS[key].stack : "", pt !== null && pt >= MIN_SIZE_PT && pt <= MAX_SIZE_PT ? "font-size:" + nearestLetterSize(pt) + "pt" : ""].filter(Boolean).join(";");
  };
  const rules = new Map<string, string>();
  const readRules = (nodes: readonly ChildNode[]): void =>
    nodes.filter(isTag).forEach((node) => {
      if (node.name !== "style") return readRules(node.children);
      const css = node.children.filter(isText).map((text) => text.data).join("").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const [, names = "", body = ""] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        for (const name of names.split(",")) {
          const found = /^\s*(?:[a-z]+\d?)?\.([\w-]+)\s*$/i.exec(name.replace("<!--", ""))?.[1];
          if (found) rules.set(found, letterOf(body));
        }
      }
    });
  readRules(doc.children);
  const walk = (nodes: readonly ChildNode[]): void => {
    for (const node of nodes.filter(isTag)) {
      const { style = "", class: names = "" } = node.attribs;
      const own = letterOf(style.replace(/&quot;/g, "'"));
      const given = [...names.split(/\s+/).map((name) => rules.get(name) ?? ""), own].filter(Boolean).join(";");
      const other = style.replace(/&quot;/g, "'").split(";").filter((part) => part.trim() !== "" && !/^\s*(?:mso-[\w-]*)?font(?:-family|-size)?\s*:/i.test(part));
      const inline = !BLOCKS.includes(node.name);
      const kept = [...other, ...(inline && given ? [given] : [])].join(";");
      if (kept) node.attribs.style = kept;
      else delete node.attribs.style;
      walk(node.children);
      if (given && HOLDERS.includes(node.name) && !node.children.some((child) => isTag(child) && BLOCKS.includes(child.name))) node.children = [new Element("span", { style: given }, node.children)];
    }
  };
  walk(doc.children);
  return serialise(doc, RAW);
}
