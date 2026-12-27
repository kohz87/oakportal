import { listSections } from "@/lib/templates/sections/list-sections";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { LiveDocument } from "../live-document";
import { sameJson } from "../same-json";

// The document somebody wrote in (mine), made before from an older text of its template (made): every section nobody changed says what the newer text says (fresh), and what was written stays in its own section, which keeps all its words.
export function withNewWords(made: LiveDocument, mine: LiveDocument, fresh: LiveDocument): LiveDocument {
  const wordsOf = ({ doc, state }: LiveDocument) => new Map([...listSections(doc), ...Object.values(state.sections).flatMap(({ parked }) => parked ?? [])].map((node) => [node.attrs.id, node]));
  const [before, now] = [wordsOf(made), wordsOf(fresh)];
  const renewed = <T extends { attrs: { id: string } }>(node: T) => (sameJson(node, before.get(node.attrs.id)) ? (now.get(node.attrs.id) ?? node) : node);
  return {
    doc: { ...mine.doc, content: mine.doc.content?.map((block) => (isSectionNode(block) ? renewed(block) : block)) },
    state: { ...mine.state, sections: Object.fromEntries(Object.entries(mine.state.sections).map(([id, one]) => [id, one.parked ? { ...one, parked: renewed(one.parked) } : one])) },
  };
}
