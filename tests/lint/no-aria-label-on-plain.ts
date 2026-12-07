import { attributeText } from "./attribute-text";
import { jsxAttribute } from "./jsx-attribute";
import { jsxTag } from "./jsx-tag";
import { parseTsx } from "./parse-tsx";
import type { Violation } from "./violation";
import { walkNodes } from "./walk-nodes";

// Rule: aria-label on a <span> or <div> with no role is ignored or mis-read by screen readers. Give the element a role, or
// use visually hidden text (and aria-hidden on the visible number), as TabBadge does.
export function noAriaLabelOnPlain(path: string, text: string): Violation[] {
  if (!text.includes("aria-label")) return [];
  const source = parseTsx(path, text);
  const hits: Violation[] = [];
  walkNodes(source, (node) => {
    const tag = jsxTag(node);
    const name = tag?.tagName.getText();
    if (!tag || (name !== "span" && name !== "div") || attributeText(jsxAttribute(tag, "aria-label")) === undefined || jsxAttribute(tag, "role")) return;
    hits.push({ line: source.getLineAndCharacterOfPosition(tag.getStart()).line + 1, message: "aria-label on a <" + name + "> with no role. Add a role (group, img, region), or use visually hidden text plus aria-hidden on the visible part." });
  });
  return hits;
}
