import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { linkedDefinitions } from "./linked-definitions";
import { readDefinitions } from "./read-definitions";
import { textFieldKeys } from "./text-field-keys";

// The text without the fields it no longer names. One that only a section of the library names stays where the text says something else of it: somebody chose what is asked here.
export function keepDefinitions(doc: TiptapNode, partials: PartialMap): TiptapNode {
  if (doc.attrs?.fields == null) return doc;
  const named = new Set(textFieldKeys(doc));
  const linked = linkedDefinitions(doc, partials);
  const kept = readDefinitions(doc).filter((field) => named.has(field.key) || linked.some((one) => one.field.key === field.key && JSON.stringify(one.field) !== JSON.stringify(field)));
  const { fields: _fields, ...attrs } = doc.attrs;
  void _fields;
  return { ...doc, attrs: kept.length > 0 ? { ...attrs, fields: kept } : attrs };
}
