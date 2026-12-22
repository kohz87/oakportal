import { createHash } from "node:crypto";
import { isTag, isText, type ChildNode, type Element } from "domhandler";
import { parseDocument } from "htmlparser2";
import type { BlockLook, DiffBlock } from "./diff-types";

const LOOKS: Record<string, BlockLook> = { p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4", h5: "h4", h6: "h4", li: "li", tr: "row", blockquote: "quote", pre: "pre" };
// Blocks that only hold others: they end the text before them and take part in the format of what they hold.
const HOLDERS = ["ul", "ol", "table", "thead", "tbody", "div"];
const SKIPPED = ["script", "style", "title", "head"];
// Everything about an element that changes how it looks, other than its words.
const FORMAT_ATTRS = ["style", "start", "colspan", "rowspan", "href", "src", "width", "height"];
const CELLS = ["td", "th"];

// The blocks of stored document HTML, for diffBlocks. A template, a standard clause and a text document all store such HTML, so the two
// sides of a compare are always read the same way. A line break is a newline, and the cells of a table row are joined by " | ".
export function htmlToBlocks(html: string): DiffBlock[] {
  const blocks: DiffBlock[] = [];
  let look: BlockLook = "p";
  let text = "";
  // The inline marks over the text, as [marks, length] runs, so one look written two ways gives one format.
  let runs: [string, number][] = [];
  const nameOf = (el: Element) => {
    const attrs = FORMAT_ATTRS.filter((attr) => el.attribs[attr]).map((attr) => attr + "=" + el.attribs[attr]!.replace(/\s/g, ""));
    // Hashed when long: an embedded picture's address is the whole picture.
    const all = attrs.join(";");
    return el.name + (all === "" ? "" : "[" + (all.length > 200 ? createHash("sha256").update(all).digest("hex") : all) + "]");
  };
  const add = (words: string, marks: string) => {
    if (words === "") return;
    text += words;
    const last = runs.at(-1);
    if (last?.[0] === marks) last[1] += words.length;
    else runs.push([marks, words.length]);
  };
  // Closes the block being read. An empty one is dropped unless it is a block of its own (a blank line, an empty row).
  const end = (path: string, keepEmpty: boolean) => {
    const words = text.trim();
    // Space around the text never counts as a change of format.
    if (runs[0]) runs[0][1] -= text.length - text.trimStart().length;
    if (runs.at(-1)) runs.at(-1)![1] -= text.length - text.trimEnd().length;
    if (words !== "" || keepEmpty) blocks.push({ look, text: words, format: JSON.stringify([path, words === "" ? [] : runs.filter(([, length]) => length > 0)]) });
    text = "";
    runs = [];
  };
  const walk = (nodes: readonly ChildNode[], path: string, marks: string, inRow: boolean, pre: boolean) => {
    const firstCell = nodes.find((node) => isTag(node) && CELLS.includes(node.name));
    for (const node of nodes) {
      if (isText(node)) {
        const words = (pre ? node.data : node.data.replace(/[\t\n\r ]+/g, " ")).replace(/\u00a0/g, " ");
        if (text !== "" || words.trim() !== "") add(words, marks);
        continue;
      }
      if (!isTag(node) || SKIPPED.includes(node.name)) continue;
      const { name } = node;
      const own = nameOf(node);
      const isBlock = Object.hasOwn(LOOKS, name);
      const innerPre = pre || name === "pre";
      if (name === "br") add("\n", marks);
      else if (inRow && name === "img") add("[picture]", marks + ">" + own);
      else if (name === "hr" || name === "img") {
        end(path, false);
        blocks.push({ look: name === "hr" ? "rule" : "picture", text: "", format: JSON.stringify([path, own]) });
      } else if (inRow) {
        if (CELLS.includes(name) && node !== firstCell) add(" | ", "");
        else if (isBlock && text !== "" && !text.endsWith(" | ")) add("\n", "");
        walk(node.children, path, own === "p" || own === "td" ? marks : marks + ">" + own, true, innerPre);
      } else if (isBlock || HOLDERS.includes(name)) {
        // The first paragraph of a list item or quotation is that item; the ones after it are paragraphs of their own.
        const isItem = name === "p" && (look === "li" || look === "quote") && text === "";
        if (!isItem) {
          end(path, false);
          look = LOOKS[name] ?? "p";
        }
        const from = blocks.length;
        walk(node.children, path + "/" + own, "", name === "tr", innerPre);
        end(path + "/" + own, isBlock && blocks.length === from);
        look = "p";
      } else walk(node.children, path, marks + ">" + own, false, innerPre);
    }
  };
  walk(parseDocument(html).children, "", "", false, false);
  end("", false);
  return blocks;
}
