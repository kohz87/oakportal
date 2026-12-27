import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { PartialMap } from "@/lib/templates/render-types";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { FieldDefinition } from "./field-definition-schema";
import { linkedDefinitions } from "./linked-definitions";
import { linkedNames } from "./linked-names";
import { readDefinitions } from "./read-definitions";
import { specDefinition } from "./spec-definition";
import { textFieldKeys } from "./text-field-keys";

// library: it stands in a section of the library only, also when the text says itself what is asked.
export type TemplateField = FieldDefinition & { library?: true };

// The fields a text asks for, as Insert field lists them: those made in it first, then the others in their order, also one from before fields could be made here (specs says what is known of it, else its name does). What the
// records or a list of people fill in is not here.
export function templateFields(doc: TiptapNode, words: PartialMap, specs: readonly FieldSpec[]): TemplateField[] {
  const mine = new Set(textFieldKeys(doc));
  const theirs = new Set(linkedNames(doc, words).flatMap((name) => { const wording = words.get(name); return wording ? textFieldKeys(wording) : []; }));
  const found = new Map<string, TemplateField>(readDefinitions(doc).map((field) => [field.key, { ...field, ...(!mine.has(field.key) && theirs.has(field.key) ? { library: true as const } : {}) }]));
  const linked = new Map(linkedDefinitions(doc, words).reverse().map(({ field }) => [field.key, field]));
  const asked = [...fieldsBySection(doc).map(({ key }) => key).filter((key) => key !== RESOLUTIONS_TEXT_KEY && !isCompanyDerivedKey(key)), ...[...mine].filter((key) => key.startsWith("item."))];
  for (const key of [...asked, ...linked.keys()]) {
    if (found.has(key)) continue;
    const field = linked.get(key) ?? specDefinition(key, specs.find((spec) => spec.key === key));
    found.set(key, { ...field, ...(mine.has(key) ? {} : { library: true as const }) });
  }
  return [...found.values()];
}
