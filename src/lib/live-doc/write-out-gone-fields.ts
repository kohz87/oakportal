import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { changeLiveText } from "./change-live-text";
import type { LiveDocument } from "./live-document";
import type { LiveState } from "./live-state-schema";
import { readLiveField } from "./read-live-field";
import { writeOutFields } from "./write-out-fields";

// The document with every field its values do not know any more as plain words, in what it said in the document it was written in (was): the words around it are somebody's own. Null when one said
// nothing there, or nothing that is known, so that no sentence loses a value in silence. A pattern asks about somebody of its list, and is as it was made.
export function writeOutGoneFields(live: LiveDocument, was: LiveState): LiveDocument | null {
  let isLost = false;
  let isGone = false;
  const settle = (node: TiptapNode): TiptapNode[] => {
    if (node.type !== OAK_FIELD) return [node.content ? { ...node, content: node.content.flatMap(settle) } : node];
    const attrs = node.attrs as FieldAttrs;
    if (readLiveField(live.state, attrs)) return [node];
    isGone = true;
    const value = readLiveField(was, attrs)?.value ?? "";
    if (value.trim() === "") isLost = true;
    return writeOutFields(node, { [attrs.key]: value });
  };
  const next = changeLiveText(live, (holder) => (holder.content && !holder.attrs?.repeat ? { ...holder, content: holder.content.flatMap(settle) } : holder));
  return isLost ? null : isGone ? next : live;
}
