import { isTiptapNode } from "./is-tiptap-node";
import type { PartialMap } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// Partials by reference name, keeping only those whose stored JSON is a tiptap document.
export function partialMap(partials: readonly { name: string; contentJson: unknown }[]): PartialMap {
  const map = new Map<string, TiptapNode>();
  for (const partial of partials) {
    if (isTiptapNode(partial.contentJson) && partial.contentJson.type === "doc") map.set(partial.name, partial.contentJson);
  }
  return map;
}
