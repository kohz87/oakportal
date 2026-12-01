import { isTag, isText, type ChildNode, type Element } from "domhandler";
import { htmlInlineRuns } from "./html-inline-runs";
import type { HtmlMarks } from "./html-run";
import type { ResolutionPrototype } from "./resolution-prototype";

// The runs of a line, with the spaces a browser would not show at its start and end dropped. Empty for a line of nothing but spaces.
export function htmlLineRuns(nodes: readonly ChildNode[], prototype: ResolutionPrototype, marks: HtmlMarks = {}): Element[] {
  const runs = htmlInlineRuns(nodes, prototype, marks);
  const trim = (run: Element | undefined, side: "start" | "end") => {
    const text = run?.children.find((child): child is Element => isTag(child) && child.name === "w:t");
    const node = text?.children[0];
    if (!text || !node || !isText(node)) return;
    node.data = side === "start" ? node.data.replace(/^ +/, "") : node.data.replace(/ +$/, "");
    if (node.data === "") text.children = [];
    if (!/^ | $/.test(node.data)) delete text.attribs["xml:space"];
  };
  trim(runs[0], "start");
  trim(runs[runs.length - 1], "end");
  return runs.filter((run) => !run.children.some((child) => isTag(child) && child.name === "w:t" && child.children.length === 0));
}
