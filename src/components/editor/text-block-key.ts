import { isRecord } from "@/lib/db/is-record";
import type { Node as ProseNode } from "@tiptap/pm/model";

const seen = new WeakMap<ProseNode, string>();

// What a line of text says, for telling whether it is still as it was made. How it is laid out does not count, nor whose copy it is in: the copy of
// somebody added later reads as it was made.
export function textBlockKey(node: ProseNode): string {
  const known = seen.get(node);
  if (known !== undefined) return known;
  const key = JSON.stringify(node.content.toJSON(), (name, value: unknown) => (name === "person" && isRecord(value) ? value.list : value));
  seen.set(node, key);
  return key;
}
