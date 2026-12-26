import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { arrangeIds } from "./arrange-ids";
import { nameLooseText } from "./name-loose-text";
import type { SectionNode } from "./sectioned-doc-schema";

// A template as one document has it: with the sections added to it (added) and in its own order. The place a template keeps for resolutions is left out once
// the order does not name it (isReplaced): the document got numbered sections of its own there instead, and a blank resolution would print beside them.
export function arrangeSections(doc: TiptapNode, order: readonly string[], added: readonly SectionNode[], isReplaced = added.some(({ attrs }) => attrs.numbered)): TiptapNode {
  const own = added.filter(({ attrs }) => order.includes(attrs.id));
  const parts = [...nameLooseText(doc).filter(({ attrs }) => attrs.repeat !== "resolutions" || !isReplaced || order.includes(attrs.id)), ...own];
  const byId = new Map(parts.map((node) => [node.attrs.id, node]));
  return { ...doc, content: arrangeIds([...byId.keys()], order).map((id) => byId.get(id)!) };
}
