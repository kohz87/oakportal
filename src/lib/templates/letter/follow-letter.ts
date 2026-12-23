import serialise from "dom-serializer";
import { isTag, isText, type ChildNode, type Element } from "domhandler";
import { parseDocument } from "htmlparser2";

const BLOCKS = ["p", "h1", "h2", "h3", "h4", "li"];
const RAW = { decodeEntities: false, encodeEntities: false } as const;

// Gives a paragraph, heading or list item whose words are all in one font or size that font or size itself. So its number or bullet, which stand
// outside the words, and the height of its lines follow it, in the PDF and in the Word file.
export function followLetter(html: string): string {
  if (!/style="[^"<>]*font-(?:family|size):/.test(html)) return html;
  const doc = parseDocument(html, RAW);
  const styleOf = (el: Element, name: string) => new RegExp("(?:^|;)" + name + ":([^;]+)").exec(el.attribs.style ?? "")?.[1] ?? null;
  // The values of one property over all the words inside, but for the clause numbers.
  const values = (nodes: readonly ChildNode[], name: string, now: string | null, out = new Set<string | null>()) => {
    for (const node of nodes) {
      if (isText(node) && node.data.trim() !== "") out.add(now);
      else if (isTag(node) && styleOf(node, "display") !== "inline-block") values(node.children, name, styleOf(node, name) ?? now, out);
    }
    return out;
  };
  const walk = (nodes: readonly ChildNode[]) => {
    for (const node of nodes.filter(isTag)) {
      if (BLOCKS.includes(node.name)) {
        for (const name of ["font-family", "font-size"]) {
          const [value, ...others] = values(node.children, name, null);
          if (value && others.length === 0 && !styleOf(node, name)) node.attribs.style = [node.attribs.style, name + ":" + value].filter(Boolean).join(";");
        }
      }
      walk(node.children);
    }
  };
  walk(doc.children);
  return serialise(doc, RAW);
}
