import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import { OAK_FIELD, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { FieldText } from "@/lib/templates/render-types";
import type { LiveState } from "./live-state-schema";
import { printedLiveValue, type IdNumbers } from "./printed-live-value";
import { readLiveField } from "./read-live-field";

// What each field under a node prints, by the node itself. A value that ends in a full stop gives it up when the sentence goes on with one.
export function liveFieldTexts(root: TiptapNode, state: LiveState, idNumbers: IdNumbers = new Map()): Map<TiptapNode, FieldText> {
  const texts = new Map<TiptapNode, FieldText>();
  const walk = (node: TiptapNode) =>
    node.content?.forEach((child, i, all) => {
      if (child.type !== OAK_FIELD) return walk(child);
      const attrs = child.attrs as FieldAttrs;
      const field = readLiveField(state, attrs);
      const value = printedLiveValue(field, idNumbers);
      texts.set(child, { label: field?.label ?? attrs.key, text: value.trim() === "" ? (field?.mayBeBlank ? "" : null) : dropDoubledStop(value, all[i + 1]?.text ?? "") });
    });
  walk(root);
  return texts;
}
