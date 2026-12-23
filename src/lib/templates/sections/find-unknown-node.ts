import { isLetterMark } from "@/lib/templates/letter/is-letter-mark";
import { agreementLayoutNodes } from "@/lib/templates/agreement/agreement-layout-nodes";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { TEMPLATE_MARK_TYPES, TEMPLATE_NODE_TYPES } from "./template-node-types";

// Why a sectioned template holds something the template editor cannot show, or null. The shape is checked before this.
export function findUnknownNode(node: TiptapNode): string | null {
  if (!TEMPLATE_NODE_TYPES.has(node.type) || node.marks?.some((mark) => !TEMPLATE_MARK_TYPES.has(mark.type) || !isLetterMark(mark))) {
    return "The template holds something the editor does not know. Reload the page and try again.";
  }
  for (const child of [...(node.content ?? []), ...agreementLayoutNodes(node)]) {
    const problem = findUnknownNode(child);
    if (problem) return problem;
  }
  return null;
}
