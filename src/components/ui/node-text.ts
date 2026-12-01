import { isValidElement, type ReactNode } from "react";

// The plain text of some React content (a link around a name, a list of pieces), for a hover title. Anything that is not text gives "".
export function nodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return "";
}
