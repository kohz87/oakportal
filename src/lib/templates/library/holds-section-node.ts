import { isRecord } from "@/lib/db/is-record";
import { OAK_AGREEMENT, OAK_FIELD, OAK_REF, OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";

const OF_ONE_TEMPLATE: ReadonlySet<unknown> = new Set([OAK_SECTION, OAK_REF, OAK_AGREEMENT, OAK_FIELD]);

// True when the JSON holds a block that belongs to one template or document, so the library cannot keep it. Walks without recursion, on any JSON at all.
export function holdsSectionNode(root: unknown): boolean {
  const stack: unknown[] = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!isRecord(node)) continue;
    if (OF_ONE_TEMPLATE.has(node.type)) return true;
    if (Array.isArray(node.content)) for (const child of node.content) stack.push(child);
  }
  return false;
}
