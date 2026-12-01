import { Text, isTag, isText, type ChildNode, type Element } from "domhandler";
import { htmlAlign } from "./html-align";
import { htmlLineRuns } from "./html-line-runs";
import { isHtmlBlockTag } from "./is-html-block-tag";
import { htmlParagraph } from "./html-paragraph";
import { htmlTableNode } from "./html-table-node";
import type { ResolutionPrototype } from "./resolution-prototype";

const HEADINGS = new Set(["h1", "h2", "h3", "h4"]);
const STEP = 360;

// The Word paragraphs and tables of agreement wording (the HTML a scope of work is written in): paragraphs, headings (bold, kept with the
// next paragraph), bullet and numbered lists (a marker and a hanging indent, nested lists indented further), quotes (indented), tables, line
// breaks and the bold, italic, underline and strike-through marks. Everything is set in the slot's own paragraph and run formatting.
export function htmlBlockNodes(nodes: readonly ChildNode[], prototype: ResolutionPrototype, indent = 0): Element[] {
  const made: Element[] = [];
  let line: ChildNode[] = [];
  const flush = (align?: "left" | "center" | "right" | "both") => {
    const runs = htmlLineRuns(line, prototype);
    line = [];
    if (runs.length > 0) made.push(htmlParagraph(prototype, runs, { ...(indent > 0 ? { indent } : {}), ...(align ? { align } : {}) }));
  };
  for (const node of nodes) {
    if (isText(node) || (isTag(node) && !isHtmlBlockTag(node))) {
      line.push(node);
      continue;
    }
    if (!isTag(node)) continue;
    flush();
    if (node.name === "table") made.push(htmlTableNode(node, prototype));
    else if (node.name === "ul" || node.name === "ol") {
      let number = 0;
      for (const item of node.children.filter((child): child is Element => isTag(child) && child.name === "li")) {
        number += 1;
        const own = item.children.filter((child) => !(isTag(child) && (child.name === "ul" || child.name === "ol")));
        const nested = item.children.filter((child) => isTag(child) && (child.name === "ul" || child.name === "ol"));
        const marker = node.name === "ol" ? number + ". " : "• ";
        const content = own.flatMap((child) => (isTag(child) && child.name === "p" ? child.children : [child]));
        made.push(htmlParagraph(prototype, htmlLineRuns([new Text(marker), ...content], prototype), { indent: indent + 720, hanging: STEP }));
        made.push(...htmlBlockNodes(nested, prototype, indent + 720 + STEP));
      }
    } else if (node.name === "blockquote") made.push(...htmlBlockNodes(node.children, prototype, indent + 720));
    else if (node.name === "hr") continue;
    else if (HEADINGS.has(node.name)) {
      const runs = htmlLineRuns(node.children, prototype, { bold: true });
      if (runs.length > 0) made.push(htmlParagraph(prototype, runs, { keepNext: true, ...(indent > 0 ? { indent } : {}), ...(htmlAlign(node) ? { align: htmlAlign(node) } : {}) }));
    } else if (node.children.some(isHtmlBlockTag)) made.push(...htmlBlockNodes(node.children, prototype, indent));
    else {
      line = node.children.slice();
      flush(htmlAlign(node));
    }
  }
  flush();
  return made;
}
