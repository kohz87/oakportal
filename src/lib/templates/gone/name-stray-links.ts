import { LINK_CODE } from "../placeholder-token";
import type { TiptapNode } from "../tiptap-types";
import { linkNotice } from "./link-notice";

// A block that prints, with a notice for each {{> name}} that stands where no section can print (stray-links.ts), so that its code never reaches paper. The same object when there is none.
export function nameStrayLinks<T extends TiptapNode>(node: T): T {
  const named = (words: string) => words.replace(LINK_CODE, (_code, name: string) => linkNotice(name));
  const { text } = node;
  if (text !== undefined) return named(text) === text ? node : { ...node, text: named(text) };
  const role = node.attrs?.role;
  const says = typeof role === "string" && named(role) !== role ? { attrs: { ...node.attrs, role: named(role) } } : null;
  const content = node.content?.map(nameStrayLinks);
  if (!says && (!content || content.every((one, i) => one === node.content![i]))) return node;
  return { ...node, ...says, ...(content ? { content } : {}) };
}
