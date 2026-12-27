import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { definitionSpec } from "./definition-spec";
import { linkedNames } from "./linked-names";
import { templateFields } from "./template-fields";

// Everything a text asks for, the first that says what a field is first: also what was only typed, in it or in the library's sections in it, as the kind its name is taken to say.
export function askedSpecs(doc: TiptapNode, words: PartialMap, specs: readonly FieldSpec[]): FieldSpec[] {
  const all = [doc, ...linkedNames(doc, words).flatMap((name) => words.get(name) ?? [])].flatMap((text) => templateFields(text, words, specs).map(definitionSpec));
  return all.filter((spec, at) => all.findIndex(({ key }) => key === spec.key) === at);
}
