import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { arrangeIds } from "./arrange-ids";
import { nameWholeText } from "./name-whole-text";
import { headIds } from "./parts/head-ids";
import { keepPartsTogether } from "./parts/keep-parts-together";
import type { SectionNode } from "./sectioned-doc-schema";
import { SIGNED_TEXT_ID } from "./signed-text-id";

// A template as one document has it: with the sections added to it (added) and in its own order. The place a template keeps for resolutions is left out once
// the order does not name it (isReplaced): the document got numbered sections of its own there instead, and a blank resolution would print beside them.
// A part of a numbered section goes where its heading goes, and comes with it.
export function arrangeSections(doc: TiptapNode, order: readonly string[], added: readonly SectionNode[], isReplaced = added.some(({ attrs }) => attrs.numbered)): TiptapNode {
  const own = added.filter(({ attrs }) => order.includes(attrs.partOf ?? attrs.id));
  const parts = [...nameWholeText(doc, order.includes(SIGNED_TEXT_ID)).filter(({ attrs }) => attrs.repeat !== "resolutions" || !isReplaced || order.includes(attrs.id)), ...own];
  const byId = new Map(parts.map((node) => [node.attrs.id, node]));
  return { ...doc, content: keepPartsTogether(arrangeIds([...byId.keys()], order), headIds(parts.map(({ attrs }) => attrs))).map((id) => byId.get(id)!) };
}
