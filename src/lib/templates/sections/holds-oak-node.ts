import { isRecord } from "@/lib/db/is-record";
import { OAK_NODE_ATTRS } from "./oak-node-schemas";

// True when an Oakportal node (section, field, reference, signature block) sits anywhere in the JSON. Walks without recursion, on
// any JSON at all, because it runs before the document is checked.
export function holdsOakNode(root: unknown): boolean {
  const stack: unknown[] = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!isRecord(node)) continue;
    if (typeof node.type === "string" && Object.hasOwn(OAK_NODE_ATTRS, node.type)) return true;
    if (Array.isArray(node.content)) for (const child of node.content) stack.push(child);
  }
  return false;
}
