import type { Node as ProseNode } from "@tiptap/pm/model";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The editor's document as it is stored: the text, and beside it the values the editor keeps on its top node. A plain copy, safe to send.
// The empty look and posts the editor puts on every block are left out: a document made before there were any would count as changed in a way nobody can change it.
export function readLiveEditor(doc: ProseNode): LiveDocument {
  const { type, content } = dropEmptyLooks(JSON.parse(JSON.stringify({ type: "doc", content: doc.content })) as TiptapNode);
  const page = pageLetterOf(doc);
  return { doc: { type, ...(page ? { attrs: { page } } : {}), content }, state: doc.attrs.live as LiveState };
}
