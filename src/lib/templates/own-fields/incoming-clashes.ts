import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { clauseLine } from "@/lib/templates/clause-line";
import { askedSpecs } from "./asked-specs";
import { definitionClashes, type DefinitionClash } from "./definition-clashes";
import { fieldDefinitions } from "./field-definitions";

// What the sections of the library that are about to go into a text ask for under a name that is there already, or in one of them before it, for something else. A field that was only typed, whose kind its
// name was taken to say, counts too: it would become another kind without a word.
export function incomingClashes(doc: TiptapNode, words: PartialMap, specs: readonly FieldSpec[], names: readonly string[]): DefinitionClash[] {
  const here = askedSpecs(doc, words, specs);
  return names.flatMap((name) => {
    const piece: TiptapNode = { type: "doc", content: [clauseLine(name)] };
    const clashes = definitionClashes(here, fieldDefinitions(piece, words).values());
    here.push(...askedSpecs(piece, words, []).filter(({ key }) => !here.some((one) => one.key === key)));
    return clashes;
  });
}
