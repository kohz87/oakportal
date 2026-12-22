import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isSectionNode } from "./is-section-node";

// The document with only the sections that are on. Text outside sections always stays, and a document without sections is
// returned as it is (the same object).
export function applySections(doc: TiptapNode, decisions: readonly { id: string; on: boolean }[]): TiptapNode {
  const on = new Set(decisions.filter((one) => one.on).map((one) => one.id));
  const content = doc.content ?? [];
  if (!content.some(isSectionNode)) return doc;
  return { ...doc, content: content.filter((node) => !isSectionNode(node) || on.has(node.attrs.id)) };
}
