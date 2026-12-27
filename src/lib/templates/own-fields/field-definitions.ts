import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { FieldDefinition } from "./field-definition-schema";
import { linkedDefinitions } from "./linked-definitions";
import { readDefinitions } from "./read-definitions";

// What each field made by somebody is in this text, by key: as the text itself says, else as the first section of the library in it does.
export function fieldDefinitions(doc: TiptapNode, partials: PartialMap): Map<string, FieldDefinition> {
  const found = new Map(readDefinitions(doc).map((field) => [field.key, field]));
  for (const { field } of linkedDefinitions(doc, partials)) if (!found.has(field.key)) found.set(field.key, field);
  return found;
}
