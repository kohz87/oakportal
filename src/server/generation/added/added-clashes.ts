import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { describeFieldType } from "@/lib/templates/fields/describe-field-type";
import { definitionClashes } from "@/lib/templates/own-fields/definition-clashes";
import { definitionSpec } from "@/lib/templates/own-fields/definition-spec";
import { fieldDefinitions } from "@/lib/templates/own-fields/field-definitions";
import type { PartialMap } from "@/lib/templates/render-types";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { LoadedSections } from "./load-added-sections";

// The added sections that can go into a document, and why another can't: it asks for something else under a name the document (here) or a section before it has already. One answer would stand for both, so it is
// left out by name and never mixed in. What stands under a heading goes with it.
// A kind that was only guessed from a name says nothing here: the section says it then.
export function addedClashes(here: readonly FieldSpec[], loaded: Pick<LoadedSections, "nodes">, partials: PartialMap): Pick<LoadedSections, "nodes" | "problems"> {
  const known = here.filter((spec) => spec.source !== "inferred");
  const problems: Record<string, string> = {};
  const nodes: SectionNode[] = [];
  for (const node of loaded.nodes) {
    const head = node.attrs.partOf ?? node.attrs.id;
    const coming = [...fieldDefinitions({ type: "doc", content: [node] }, partials).values()];
    const [clash] = definitionClashes(known, coming);
    if (clash) problems[head] = "The section “" + node.attrs.title + "” asks for “" + clash.label + "” as " + describeFieldType(clash.there) + ", and this document has a “" + clash.here.label + "” that is " + describeFieldType(clash.here) + ". In the library, put a new field with another name in its place, or remove the section here.";
    else {
      known.push(...coming.map(definitionSpec));
      nodes.push(node);
    }
  }
  return { nodes: nodes.filter(({ attrs }) => !Object.hasOwn(problems, attrs.partOf ?? attrs.id)), problems };
}
