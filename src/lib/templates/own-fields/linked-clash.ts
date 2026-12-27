import { describeFieldType } from "@/lib/templates/fields/describe-field-type";
import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { definitionSpec } from "./definition-spec";
import { linkedDefinitions } from "./linked-definitions";
import { readDefinitions } from "./read-definitions";
import { sameKind } from "./same-kind";

// Two sections of the library in one text that ask for different things under one name, as "“Amount” as Number, and as Text", or null. Where the text says itself what is asked, that was chosen and nothing is wrong.
export function linkedClash(doc: TiptapNode, partials: PartialMap): string | null {
  const own = new Set(readDefinitions(doc).map(({ key }) => key));
  const known = new Map<string, ReturnType<typeof definitionSpec>>();
  for (const { field } of linkedDefinitions(doc, partials)) {
    const [here, there] = [known.get(field.key), definitionSpec(field)];
    if (here && !own.has(field.key) && !sameKind(here, there)) return "“" + here.label + "” as " + describeFieldType(here) + ", and as " + describeFieldType(there);
    if (!here) known.set(field.key, there);
  }
  return null;
}
