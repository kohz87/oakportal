import { isTag, type Element, type ParentNode } from "domhandler";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { readDocxParts } from "@/lib/templates/oak-doc/read-docx-parts";
import { readZipPart } from "@/lib/templates/oak-doc/read-zip-part";
import type { DiffBlock } from "./diff-types";
import { wordParagraphText } from "./word-paragraph-text";

// The words of a Word file as blocks for diffBlocks: its paragraphs and table rows, then those of its headers and footers. Only words are
// read, so a change of layout alone does not show; whoever draws the compare says so.
export async function wordToBlocks(bytes: Uint8Array): Promise<DiffBlock[]> {
  const blocks: DiffBlock[] = [];
  const walk = (parent: ParentNode) => {
    for (const node of parent.children) {
      if (!isTag(node)) continue;
      if (node.name === "w:p") blocks.push({ text: wordParagraphText(node), look: "p", format: "" });
      else if (node.name === "w:tr") blocks.push({ text: rowText(node), look: "row", format: "" });
      else walk(node);
    }
  };
  // A table inside a cell is read as part of that cell.
  const rowText = (row: Element) =>
    findDescendants(row, "w:tc")
      .filter((cell) => nearestRow(cell) === row)
      .map((cell) => findDescendants(cell, "w:p").map(wordParagraphText).filter((text) => text !== "").join("\n"))
      .join(" | ");
  const nearestRow = (cell: Element) => {
    let up = cell.parent;
    while (up && !(isTag(up) && up.name === "w:tr")) up = up.parent;
    return up;
  };
  const zip = await openDocxZip(bytes);
  for (const name of readDocxParts(zip)) walk(parseWordXml((await readZipPart(zip, name)) ?? "").doc);
  return blocks;
}
