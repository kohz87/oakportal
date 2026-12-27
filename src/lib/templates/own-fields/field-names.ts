import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readDefinitions } from "./read-definitions";

// What the fields made in a text and in the library's sections are called, by key: the text's own name for one counts.
export function fieldNames(doc: unknown, words: ReadonlyMap<string, TiptapNode>): ReadonlyMap<string, string> {
  return new Map([...[...words.values()].flatMap(readDefinitions).reverse(), ...readDefinitions(doc)].map(({ key, label }) => [key, label]));
}
