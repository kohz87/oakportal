import type { Node as ProseNode } from "@tiptap/pm/model";

const seen = new WeakMap<ProseNode, string>();

// What a line of text says, for telling whether it is still as it was made. How it is laid out does not count.
export function textBlockKey(node: ProseNode): string {
  const known = seen.get(node);
  if (known !== undefined) return known;
  const key = JSON.stringify(node.content.toJSON());
  seen.set(node, key);
  return key;
}
