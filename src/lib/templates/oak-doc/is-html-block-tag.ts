import { isTag, type ChildNode } from "domhandler";

const BLOCK_TAGS = new Set(["p", "div", "h1", "h2", "h3", "h4", "ul", "ol", "li", "table", "blockquote", "pre", "hr", "tr", "td", "th", "tbody", "thead"]);

// True for an element that is a block of its own, not part of a line of text.
export function isHtmlBlockTag(node: ChildNode): boolean {
  return isTag(node) && BLOCK_TAGS.has(node.name);
}
