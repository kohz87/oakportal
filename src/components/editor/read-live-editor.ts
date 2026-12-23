import type { Node as ProseNode } from "@tiptap/pm/model";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The editor's document as it is stored: the text, and beside it the values the editor keeps on its top node. A plain copy, safe to send.
export function readLiveEditor(doc: ProseNode): LiveDocument {
  const { type, content } = JSON.parse(JSON.stringify({ type: "doc", content: doc.content })) as TiptapNode;
  const page = pageLetterOf(doc);
  return { doc: { type, ...(page ? { attrs: { page } } : {}), content }, state: doc.attrs.live as LiveState };
}
