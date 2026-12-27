import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { fieldDefinitions } from "./field-definitions";

// What the fields made in a text and in the library's sections it takes in are called, by key: the text's own name for one counts, then that of the first section. words may hold more of the library; what the text does not take in names nothing.
export function fieldNames(doc: unknown, words: ReadonlyMap<string, TiptapNode>): ReadonlyMap<string, string> {
  return new Map(isTiptapNode(doc) ? [...fieldDefinitions(doc, words).values()].map(({ key, label }) => [key, label]) : []);
}
