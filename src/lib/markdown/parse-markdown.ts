import { isMarkdownRule } from "./is-markdown-rule";
import { matchMarkdownHeading } from "./match-markdown-heading";
import { matchMarkdownListItem } from "./match-markdown-list-item";
import { parseMarkdownInline } from "./parse-markdown-inline";
import { parseMarkdownList } from "./parse-markdown-list";
import { parseMarkdownTable } from "./parse-markdown-table";
import { startsMarkdownBlock } from "./starts-markdown-block";
import type { MdBlock } from "./markdown-types";

// Quotes inside quotes stop being read as quotes past this depth; "> > > >" typed 2000 times stays cheap.
const MAX_QUOTE_DEPTH = 3;

// Parses an answer (Markdown, GFM tables included) into blocks. Line by line and forward only: every line is read a small,
// fixed number of times, so the cost grows with the text and never with how the text is arranged.
export function parseMarkdown(text: string, depth = 0): MdBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MdBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }
    const fence = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s`]*)/.exec(line);
    if (fence) {
      const mark = fence[1][0];
      const body: string[] = [];
      i++;
      // An unclosed fence runs to the end of the answer, as in GFM.
      while (i < lines.length && !(lines[i].trim().length >= fence[1].length && [...lines[i].trim()].every((ch) => ch === mark))) body.push(lines[i++]);
      i++;
      blocks.push({ type: "code", lang: fence[2], text: body.join("\n") });
      continue;
    }
    const heading = matchMarkdownHeading(line);
    if (heading) {
      blocks.push({ type: "heading", level: heading.level, children: parseMarkdownInline(heading.text) });
      i++;
      continue;
    }
    if (isMarkdownRule(line)) {
      blocks.push({ type: "rule" });
      i++;
      continue;
    }
    if (/^ {0,3}>/.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && /^ {0,3}>/.test(lines[i])) inner.push(lines[i++].replace(/^ {0,3}> ?/, ""));
      blocks.push(
        depth < MAX_QUOTE_DEPTH
          ? { type: "quote", children: parseMarkdown(inner.join("\n"), depth + 1) }
          : { type: "quote", children: [{ type: "paragraph", children: [{ type: "text", text: inner.join("\n") }] }] },
      );
      continue;
    }
    const table = parseMarkdownTable(lines, i);
    if (table) {
      blocks.push(table.block);
      i = table.next;
      continue;
    }
    if (matchMarkdownListItem(line)) {
      const { list, next } = parseMarkdownList(lines, i);
      blocks.push(list);
      i = next;
      continue;
    }
    const para = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !startsMarkdownBlock(lines, i)) para.push(lines[i++].trim());
    blocks.push({ type: "paragraph", children: parseMarkdownInline(para.join("\n")) });
  }
  return blocks;
}
