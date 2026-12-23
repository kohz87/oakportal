import { ExternalHyperlink, Tab, TextRun, type ParagraphChild } from "docx";
import { isTag, isText, type ChildNode } from "domhandler";
import { imageRun } from "./image-run";
import { numberRun } from "./number-run";
import { readStyle } from "./read-style";
import type { BlockContext, RunStyle } from "./types";

const SAFE_LINK = /^(https?:\/\/|mailto:)[^\s"'<>]+$/i;

const TAG_STYLE: Record<string, RunStyle> = {
  strong: { bold: true },
  b: { bold: true },
  em: { italics: true },
  i: { italics: true },
  u: { underline: true },
  s: { strike: true },
  strike: { strike: true },
  del: { strike: true },
  code: { font: "Courier New" },
};

// The text runs of inline content: text, bold, italic, underline, strike, links, line breaks and pictures.
export function inlineRuns(nodes: ChildNode[], style: RunStyle, ctx: BlockContext): ParagraphChild[] {
  const out: ParagraphChild[] = [];
  for (const node of nodes) {
    if (isText(node)) {
      const text = node.data.replace(ctx.keepsSpaces ? /[\t\r\n]/g : /\s+/g, " ");
      if (text !== "") out.push(new TextRun({ ...style, underline: style.underline ? {} : undefined, text }));
      continue;
    }
    if (!isTag(node)) continue;
    if (readStyle(node).look?.kind === "tab") {
      out.push(new TextRun({ ...style, underline: style.underline ? {} : undefined, children: [new Tab()] }));
      continue;
    }
    const number = numberRun(node, style);
    if (number) {
      out.push(number);
    } else if (node.name === "br") {
      out.push(new TextRun({ break: 1 }));
    } else if (node.name === "img") {
      const run = imageRun(node, ctx.widthPx, ctx.maxImageHeightPx);
      if (run) out.push(run);
    } else if (node.name === "a" && SAFE_LINK.test((node.attribs.href ?? "").trim())) {
      const linkStyle: RunStyle = { ...style, color: "0563C1", underline: true };
      const children = inlineRuns(node.children, linkStyle, ctx).filter((child): child is TextRun => child instanceof TextRun);
      out.push(new ExternalHyperlink({ link: node.attribs.href.trim(), children }));
    } else {
      out.push(...inlineRuns(node.children, { ...style, ...TAG_STYLE[node.name], ...readStyle(node).run }, ctx));
    }
  }
  return out;
}
