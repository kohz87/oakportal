import type { Node as ProseNode } from "@tiptap/pm/model";
import { followLetter } from "@/lib/templates/letter/follow-letter";
import { PLACE_PROPERTY } from "@/lib/templates/sheets/place-property";
import type { PrintedCopy } from "@/lib/templates/sheets/sheet-types";
import type { PageFont } from "@/lib/templates/template-page-css";
import { wrapLooseLines } from "./wrap-loose-lines";

const BLOCKS = "p,h1,h2,h3,h4,pre,hr,[data-loose]";

// An older made document as it prints (edited-document-html.ts). html: what is stored of it, which until somebody types is what it was opened with, and holds a signature block whole; drawn: what its editor gives, block for block
// in the order of doc, for where the stored text has other blocks.
export function printHtml(doc: ProseNode, { html, drawn }: { html: string; drawn: string }, font: PageFont, follows: boolean): PrintedCopy {
  const read = (text: string) => new DOMParser().parseFromString(text, "text/html");
  const places: number[] = [];
  doc.descendants((node, pos) => {
    if (node.isTextblock || node.type.name === "horizontalRule") places.push(pos);
  });
  const stored = read(html);
  wrapLooseLines(stored.body);
  const page = stored.querySelectorAll(BLOCKS).length === places.length ? stored : read(drawn);
  page.querySelectorAll(BLOCKS).forEach((block, index) => {
    if (places[index] !== undefined) block.setAttribute("style", PLACE_PROPERTY + ":" + places[index] + ";" + (block.getAttribute("style") ?? ""));
  });
  page.body.querySelectorAll("table").forEach((table) => table.classList.add("tpl-table"));
  const body = page.body.innerHTML;
  return { body: follows ? followLetter(body) : body, font, ownNumbers: true };
}
