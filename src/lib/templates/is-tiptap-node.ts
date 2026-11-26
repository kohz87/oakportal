import type { TiptapNode } from "./tiptap-types";

// True for a plain object with a string type, which is all the renderer needs to walk it.
export function isTiptapNode(value: unknown): value is TiptapNode {
  return typeof value === "object" && value !== null && !Array.isArray(value) && typeof (value as { type?: unknown }).type === "string";
}
