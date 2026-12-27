import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { FieldDefinition } from "./field-definition-schema";
import { linkedNames } from "./linked-names";
import { readDefinitions } from "./read-definitions";

// The fields made in the library's sections a text takes in, and in those inside them, in the order they stand. from: the section, by reference name.
export function linkedDefinitions(doc: TiptapNode, partials: PartialMap): { from: string; field: FieldDefinition }[] {
  return linkedNames(doc, partials).flatMap((from) => readDefinitions(partials.get(from)).map((field) => ({ from, field })));
}
