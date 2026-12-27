import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { definitionSpec } from "./definition-spec";
import { fieldDefinitions } from "./field-definitions";

// What is known of a text's fields as it stands in the editor: what is made in it and in the library's sections in it, and for the rest what its published version knew (specs).
export function specsNow(doc: TiptapNode, words: PartialMap, specs: readonly FieldSpec[]): FieldSpec[] {
  const made = fieldDefinitions(doc, words);
  return [...[...made.values()].map(definitionSpec), ...specs.filter((spec) => !spec.own && !made.has(spec.key))];
}
