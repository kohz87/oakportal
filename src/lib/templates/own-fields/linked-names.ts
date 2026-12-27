import type { PartialMap } from "@/lib/templates/render-types";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The library's sections a text takes in, and those inside them, by reference name, in the order they stand.
export function linkedNames(doc: TiptapNode, partials: PartialMap): string[] {
  const names = new Set(templatePartialKeys(doc));
  // A set gives what is added while it is walked too, each name once.
  for (const name of names) for (const inner of partials.has(name) ? templatePartialKeys(partials.get(name)!) : []) names.add(inner);
  return [...names];
}
