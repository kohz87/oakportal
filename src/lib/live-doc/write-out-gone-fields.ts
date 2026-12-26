import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { changeLiveText } from "./change-live-text";
import { gapText } from "./gap-text";
import type { LiveDocument } from "./live-document";
import type { LiveState } from "./live-state-schema";
import { readLiveField } from "./read-live-field";
import { writeOutFields } from "./write-out-fields";

// A question whose place in the text went, with what it said there; "" when it said nothing.
export type GoneField = { label: string; value: string };

// The document with every field its values do not know any more as plain words, in what it said in the document it was written in (was): the words around it are somebody's own. One that said nothing is a
// gap that can be seen (gap-text.ts), so that no sentence loses a value in silence. onGone is told of each. A pattern asks about somebody of its list, and is as it was made.
export function writeOutGoneFields(live: LiveDocument, was: LiveState, onGone?: (gone: GoneField) => void): LiveDocument {
  let isGone = false;
  const settle = (node: TiptapNode): TiptapNode[] => {
    if (node.type !== OAK_FIELD) return [node.content ? { ...node, content: node.content.flatMap(settle) } : node];
    const attrs = node.attrs as FieldAttrs;
    if (readLiveField(live.state, attrs)) return [node];
    isGone = true;
    const { value, label } = readLiveField(was, attrs) ?? { value: "", label: attrs.key };
    onGone?.({ label, value: value.trim() });
    return writeOutFields(node, { [attrs.key]: value.trim() === "" ? gapText(label) : value });
  };
  const next = changeLiveText(live, (holder) => (holder.content && !holder.attrs?.repeat ? { ...holder, content: holder.content.flatMap(settle) } : holder));
  return isGone ? next : live;
}
