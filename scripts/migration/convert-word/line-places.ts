import { isTag, type ChildNode, type Element, type ParentNode } from "domhandler";
import { findAll, getAttributeValue, textContent } from "domutils";
import { parseDocument } from "htmlparser2";
import { SAMPLE_RESOLUTIONS, SAMPLE_SUBJECT } from "../../../src/lib/templates/oak-doc/to-tiptap/sample-fill";
import type { LinePlace } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { BULLET_LETTER } from "./pdf-letters";
import type { PdfLine } from "./read-pdf-lines";

// Says for a printed line which kind of thing of the converted page it is in, by its words; these go no further.
export function linePlaces(html: string): (line: PdfLine) => LinePlace {
  const bare = (text: string) => text.normalize("NFKC").replace(/[\s\u00ad\u200b]/g, "");
  const RESOLUTIONS = [SAMPLE_SUBJECT, ...SAMPLE_RESOLUTIONS.flatMap(({ heading, wording }) => [heading, wording])].map(bare);
  // The number or bullet a list writes itself.
  const NUMBER = new RegExp("^(?:" + BULLET_LETTER + "|[-–]|\\(?[0-9a-zA-Z]{1,5}[.)])");

  // Whether a line is made of pieces of these cells, from the left to the right.
  const isAcross = (line: string, cells: readonly string[]): boolean => {
    let rest = line;
    for (const cell of cells) {
      let length = rest.length;
      while (length > 0 && !cell.includes(rest.slice(0, length))) length--;
      rest = rest.slice(length);
    }
    return rest === "";
  };
  const main = findAll((one) => one.name === "main", parseDocument(html).children)[0];
  const blocks: { words: string; kind: LinePlace }[] = [];
  const rows: string[][] = [];
  const styleOf = (one: Element) => getAttributeValue(one, "style") ?? "";
  const read = (parent: ParentNode | undefined, inside: LinePlace | null) => {
    const children = (parent?.children ?? []).filter((one: ChildNode): one is Element => isTag(one));
    children.forEach((one, index) => {
      if (one.name === "tr") rows.push(one.children.filter(isTag).map((cell) => bare(textContent(cell))));
      if (["ul", "ol"].includes(one.name)) return read(one, "list");
      const isSigned = one.name === "div" && /break-inside:avoid/.test(styleOf(one));
      if (!/^(?:p|h[1-6]|pre)$/.test(one.name)) return read(one, isSigned ? "signature block" : one.name === "table" ? "table row" : inside);
      const words = bare(textContent(one));
      const signs = [one, children[index - 1]].some((each) => each !== undefined && / (?:under|over)=/.test(styleOf(each)));
      const has = findAll((each) => styleOf(each).includes("--oak-look:tab"), one.children).length > 0;
      const kind = inside ?? (/^h/.test(one.name) ? "heading" : signs ? "signature block" : has ? "tabbed" : "plain");
      blocks.push({ words, kind });
    });
  };
  read(main, null);
  return (line) => {
    const all = line.letters.map((letter) => letter.char).join("");
    for (const words of [all, all.replace(NUMBER, "")]) {
      if (words === "") continue;
      if (RESOLUTIONS.some((one) => one.includes(words))) return "resolution";
      const found = blocks.find((one) => one.words.includes(words));
      if (found) return found.kind;
    }
    return rows.some((cells) => isAcross(all, cells)) ? "table row" : "plain";
  };
}
