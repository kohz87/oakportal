import { isTag, isText, type ChildNode, type Element } from "domhandler";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

type Mark = NonNullable<TiptapNode["marks"]>[number];

const MARKS: Record<string, string> = { b: "bold", strong: "bold", i: "italic", em: "italic", u: "underline", ins: "underline", s: "strike", strike: "strike", del: "strike" };
const HOLDERS = "div section article header footer main address center figure figcaption dl dt dd form fieldset legend nav aside details summary tbody thead tfoot caption tr td th li body html".split(" ");
const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"];

// The blocks of the template editor for stored HTML: paragraphs, headings, lists, tables, quotes and rules, with bold, italics, underline, strikethrough, links and alignment. What only holds
// others is left out; fonts, sizes and colours are not read. Every word stays, in its order (html-as-section.ts compares them).
export function htmlToBlockNodes(nodes: readonly ChildNode[], given: readonly Mark[] = [], pre = false): TiptapNode[] {
  const alignOf = (el: Element) => /text-align:\s*(left|center|right|justify)/i.exec(el.attribs.style ?? "")?.[1]?.toLowerCase() ?? /^(left|center|right|justify)$/i.exec(el.attribs.align ?? "")?.[0].toLowerCase();
  const orLine = (blocks: TiptapNode[]): TiptapNode[] => (blocks.length > 0 ? blocks : [{ type: "paragraph" }]);
  const span = (el: Element, name: string) => Math.min(50, Math.max(1, Number.parseInt(el.attribs[name] ?? "1", 10) || 1));
  const blocks: TiptapNode[] = [];
  let line: TiptapNode[] = [];
  const end = () => {
    const last = line.at(-1);
    if (last?.type === "text") last.text = last.text!.replace(/[ \t]+$/, "");
    const content = line.filter((node) => node.type !== "text" || node.text !== "");
    if (content.length > 0) blocks.push({ type: "paragraph", content });
    line = [];
  };
  const add = (text: string, marks: readonly Mark[]) => {
    const start = line.length === 0 || line.at(-1)!.type === "hardBreak";
    const words = pre ? text : text.replace(/[ \t\r\n]+/g, " ").replace(start ? /^ / : /^$/, "");
    if (words === "") return;
    const last = line.at(-1);
    if (last?.type === "text" && JSON.stringify(last.marks ?? []) === JSON.stringify(marks)) last.text += words;
    else line.push({ type: "text", text: words, ...(marks.length > 0 ? { marks: [...marks] } : {}) });
  };
  const items = (el: Element, marks: readonly Mark[]) => {
    const all: ChildNode[][] = [];
    for (const child of el.children) {
      if (isTag(child) && child.name === "li") all.push(child.children);
      else if (isTag(child) || (isText(child) && child.data.trim() !== "")) all.push([child]);
    }
    return all.map((children): TiptapNode => {
      const inner = orLine(htmlToBlockNodes(children, marks, pre));
      return { type: "listItem", content: inner[0]!.type === "paragraph" ? inner : [{ type: "paragraph" }, ...inner] };
    });
  };
  const rows = (el: Element, marks: readonly Mark[]): TiptapNode[] =>
    el.children.filter(isTag).flatMap((child): TiptapNode[] => {
      if (["tbody", "thead", "tfoot"].includes(child.name)) return rows(child, marks);
      if (child.name !== "tr") return [];
      const cells = child.children.filter(isTag).filter((cell) => cell.name === "td" || cell.name === "th");
      return cells.length === 0 ? [] : [{ type: "tableRow", content: cells.map((cell) => ({ type: cell.name === "th" ? "tableHeader" : "tableCell", attrs: { colspan: span(cell, "colspan"), rowspan: span(cell, "rowspan") }, content: orLine(htmlToBlockNodes(cell.children, marks, pre)) })) }];
    });
  const block = (el: Element, marks: readonly Mark[]) => {
    end();
    const { name } = el;
    const align = alignOf(el);
    if (name === "hr") blocks.push({ type: "horizontalRule" });
    else if (name === "ul" || name === "ol") {
      const content = items(el, marks);
      if (content.length > 0) blocks.push({ type: name === "ul" ? "bulletList" : "orderedList", ...(name === "ol" ? { attrs: { start: Number.parseInt(el.attribs.start ?? "1", 10) || 1 } } : {}), content });
    } else if (name === "table") {
      const caption = el.children.filter(isTag).filter((child) => child.name === "caption");
      const content = rows(el, marks);
      blocks.push(...htmlToBlockNodes(caption, marks, pre), ...(content.length > 0 ? [{ type: "table", content }] : []));
    } else if (name === "blockquote") blocks.push({ type: "blockquote", content: orLine(htmlToBlockNodes(el.children, marks, pre)) });
    else if (name === "pre") blocks.push(...htmlToBlockNodes(el.children, marks, true));
    else {
      const inner = htmlToBlockNodes(el.children, marks, pre);
      const level = HEADINGS.includes(name) ? Math.min(3, HEADINGS.indexOf(name) + 1) : null;
      const shown = name === "p" ? orLine(inner) : inner;
      blocks.push(
        ...shown.map((one): TiptapNode => {
          if (one.type !== "paragraph" && one.type !== "heading") return one;
          const attrs = { ...one.attrs, ...(level !== null && one.type === "paragraph" ? { level } : {}), ...(align && one.attrs?.textAlign === undefined ? { textAlign: align } : {}) };
          return { ...one, type: level === null ? one.type : "heading", ...(Object.keys(attrs).length > 0 ? { attrs } : {}) };
        }),
      );
    }
  };
  const walk = (all: readonly ChildNode[], marks: readonly Mark[]) => {
    for (const node of all) {
      if (isText(node)) add(node.data, marks);
      if (!isTag(node)) continue;
      const { name } = node;
      const href = name === "a" ? /^(https?:|mailto:)\S+$/i.exec(node.attribs.href ?? "")?.[0] : undefined;
      const mark: Mark | null = MARKS[name] ? { type: MARKS[name] } : href ? { type: "link", attrs: { href } } : null;
      if (name === "br") line.push({ type: "hardBreak" });
      else if (["p", "ul", "ol", "table", "blockquote", "pre", "hr", ...HEADINGS, ...HOLDERS].includes(name)) block(node, marks);
      else walk(node.children, mark && !marks.some((one) => one.type === mark.type) ? [...marks, mark] : marks);
    }
  };
  walk(nodes, given);
  end();
  return blocks;
}
