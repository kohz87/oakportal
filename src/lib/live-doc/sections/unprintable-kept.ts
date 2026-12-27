import { LINK_CODE } from "@/lib/templates/placeholder-token";
import { MISSING_NOTICE } from "@/lib/templates/gone/link-notice";
import { listSections } from "@/lib/templates/sections/list-sections";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveDocument } from "../live-document";

// The names of the sections, on or off, that hold a place where a section of the library can't print, which the newer text of the template (fresh) does not have: kept with what somebody wrote in them (with-new-words.ts) they would keep the document
// from being finalised.
export function unprintableKept(kept: LiveDocument, fresh: LiveDocument): string[] {
  const read = (node: TiptapNode): string => node.text ?? (node.content ?? []).map((one) => (one.type === "text" ? read(one) : "\n" + read(one) + "\n")).join("");
  const codesOf = (node: SectionNode | undefined) => (node ? [MISSING_NOTICE, LINK_CODE].flatMap((code) => [...read(node).matchAll(code)].map(([text]) => text)) : []);
  const nodesOf = ({ doc, state }: LiveDocument) => new Map([...listSections(doc), ...Object.values(state.sections).flatMap(({ parked }) => parked ?? [])].map((node) => [node.attrs.id, node]));
  const now = nodesOf(fresh);
  const nodes = nodesOf(kept);
  return kept.state.sectionOrder.flatMap((id) => {
    const node = nodes.get(id);
    const known = codesOf(now.get(id));
    return node && codesOf(node).some((code) => !known.includes(code)) ? [sectionLabel(node.attrs.title)] : [];
  });
}
