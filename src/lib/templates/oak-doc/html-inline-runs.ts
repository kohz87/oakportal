import { isTag, isText, type ChildNode, type Element } from "domhandler";
import { htmlRun, type HtmlMarks } from "./html-run";
import { isHtmlBlockTag } from "./is-html-block-tag";
import type { ResolutionPrototype } from "./resolution-prototype";

// The runs of one line of agreement wording: text (spaces collapsed as a browser would), line breaks, and the bold, italic, underline and
// strike-through the markup asks for. Any other inline tag (a link, a span) just passes its text through.
export function htmlInlineRuns(nodes: readonly ChildNode[], prototype: ResolutionPrototype, marks: HtmlMarks = {}): Element[] {
  const runs: Element[] = [];
  for (const node of nodes) {
    if (isText(node)) {
      const text = node.data.replace(/\s+/g, " ");
      if (text !== "") runs.push(htmlRun(prototype, { text }, marks));
    } else if (isTag(node)) {
      if (node.name === "br") runs.push(htmlRun(prototype, { lineBreak: true }, marks));
      else if (!isHtmlBlockTag(node)) {
        const next: HtmlMarks = {
          bold: marks.bold || node.name === "strong" || node.name === "b",
          italic: marks.italic || node.name === "em" || node.name === "i",
          underline: marks.underline || node.name === "u",
          strike: marks.strike || node.name === "s",
        };
        runs.push(...htmlInlineRuns(node.children, prototype, next));
      }
    }
  }
  return runs;
}
