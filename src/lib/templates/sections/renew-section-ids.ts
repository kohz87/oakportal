import { isRecord } from "@/lib/db/is-record";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { OAK_REF, OAK_SECTION } from "./oak-node-schemas";

// A copy of a document whose sections all have new ids, with the references inside it and the parts of a numbered section following their section, and the old id to new
// id list. A reference to a section that is not in the document keeps its id, so it still shows as missing: no new id ever equals
// it. Nothing else changes and the given document is left alone. makeId gives a different valid section id each time (newId on
// the server); it is passed in because this also runs in the browser.
export function renewSectionIds<T extends TiptapNode>(doc: T, makeId: () => string): { doc: T; ids: ReadonlyMap<string, string> } {
  const taken = new Set<unknown>();
  const sections: string[] = [];
  const collect = (node: TiptapNode): void => {
    if (node.type === OAK_REF) taken.add(node.attrs?.sectionId);
    if (node.type === OAK_SECTION && typeof node.attrs?.id === "string") {
      taken.add(node.attrs.id);
      sections.push(node.attrs.id);
    }
    if (Array.isArray(node.content)) node.content.filter(isRecord).forEach((child) => collect(child as TiptapNode));
  };
  collect(doc);
  const ids = new Map<string, string>();
  for (const old of sections) {
    let id = makeId();
    while (taken.has(id)) id = makeId();
    taken.add(id);
    ids.set(old, id);
  }
  const renew = <N extends TiptapNode>(node: N): N => {
    const key = node.type === OAK_SECTION ? "id" : node.type === OAK_REF ? "sectionId" : null;
    const next = key ? ids.get(node.attrs?.[key] as string) : undefined;
    const head = node.type === OAK_SECTION ? ids.get(node.attrs?.partOf as string) : undefined;
    return {
      ...node,
      ...(key && next ? { attrs: { ...node.attrs, [key]: next, ...(head ? { partOf: head } : {}) } } : {}),
      ...(Array.isArray(node.content) ? { content: node.content.map((child) => (isRecord(child) ? renew(child) : child)) } : {}),
    };
  };
  return { doc: renew(doc), ids };
}
