import { countNoun } from "@/lib/labels/count-noun";
import { joinNames } from "@/lib/labels/join-names";
import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isUnknownField } from "@/lib/templates/fields/is-unknown-field";
import { linkedNames } from "@/lib/templates/own-fields/linked-names";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE, FIELD_TOKEN, PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import type { PartialMap } from "@/lib/templates/render-types";
import { repeatAliases } from "@/lib/templates/repeat-aliases";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

const SHOWN = 3;

// What to say beside Publish about braces that hold no field anybody knows, in the text or in the library's sections in it (words): those print as they are, or as a blank, until somebody writes the words into each document
// (list-gaps.ts). It keeps nobody from publishing. specs: what is known of its fields. Null when all are known.
export function unknownFieldsNote(doc: TiptapNode, words: PartialMap, specs: readonly FieldSpec[]): string | null {
  const texts = [doc, ...linkedNames(doc, words).flatMap((name) => words.get(name) ?? [])];
  const aliases = new Set(texts.flatMap((text) => [...repeatAliases(text)]));
  const known = new Map(specs.map((spec) => [spec.key, spec]));
  const isKnown = (token: string) => {
    if ([PARTIAL_LINE, EACH_OPEN_LINE, EACH_CLOSE_LINE].some((line) => line.test(token))) return true;
    const key = [...token.matchAll(FIELD_TOKEN)][0]?.[1];
    if (!key) return false;
    const head = key.split(".")[0]!;
    const spec = known.get(key);
    return aliases.has(head) || known.has(head) || (spec !== undefined && spec.source !== "inferred") || !isUnknownField(key, spec?.label);
  };
  const found = new Set(texts.flatMap(collectTextBlocks).flatMap((text) => text.match(/\{\{[^{}\n]{1,300}\}\}/g) ?? []));
  const unknown = [...found].filter((token) => !isKnown(token)).map((token) => "“" + (token.length > 60 ? token.slice(0, 57) + "…}}" : token) + "”");
  if (unknown.length === 0) return null;
  if (unknown.length === 1) return unknown[0] + " is not a known field: it has to be written into each document.";
  const more = unknown.length - SHOWN;
  return joinNames([...unknown.slice(0, SHOWN), ...(more > 0 ? [countNoun(more, "other")] : [])]) + " are not known fields: they have to be written into each document.";
}
