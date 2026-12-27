import { personRule } from "@/lib/templates/repeats/person-rule";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { arrangeIds } from "../arrange-ids";
import type { SectionTicks } from "../decide-sections";
import { isSectionNode } from "../is-section-node";
import { listSections } from "../list-sections";
import type { SectionAttrs } from "../oak-node-schemas";
import { headIds } from "./head-ids";
import { ownRule } from "./own-rule";
import { partIdOf } from "./part-id-of";

// A template as a document from before a heading and what stands under it were one section (join-numbered-parts.ts) needs it. Such a document could have one of the two switched off and not the other, or
// stand them apart; one row cannot say that, so there the two stay two sections, each with its own switch and rule, and print what they printed. Once their switches agree and they stand together, they are one.
// ticks: what somebody switched in this document, for the batch or for it alone. order: the order it keeps, if any. The given template when nothing of that is so.
export function keepOldSwitches<T extends TiptapNode>(doc: T, ticks: SectionTicks, order: readonly string[] = []): T {
  const all = listSections(doc).map(({ attrs }) => attrs);
  const heads = headIds(all);
  if (all.every(({ id }) => heads.get(id) === id)) return doc;
  const byId = new Map(all.map((attrs) => [attrs.id, attrs]));
  const at = new Map(arrangeIds([...new Set([...byId.keys(), ...order])], order).map((id, place) => [id, place]));
  const tick = (id: string) => (Object.hasOwn(ticks, id) ? ticks[id] === true : null);
  const isApart = (part: SectionAttrs, head: SectionAttrs) => {
    if (part.id === partIdOf(head.id)) return false;
    const before = all.filter(({ id }) => heads.get(id) === head.id).findIndex(({ id }) => id === part.id);
    if (at.get(part.id) !== at.get(head.id)! + before) return true;
    const [above, own] = [head.use === "required" ? true : tick(head.id), tick(part.id)];
    if (ownRule(part)) return above === false && own !== false;
    // Two that start differently were never two rows of an older document.
    if (part.use !== head.use || part.use === "required" || above === own) return false;
    return ownRule(head) ? personRule(part) === null : (above ?? head.use === "on") !== (own ?? part.use === "on");
  };
  let isChanged = false;
  const content = (doc.content ?? []).map((node): TiptapNode => {
    const head = isSectionNode(node) ? byId.get(heads.get(node.attrs.id)!) : undefined;
    if (!isSectionNode(node) || !head || head.id === node.attrs.id || !isApart(node.attrs, head)) return node;
    isChanged = true;
    const { partOf: _head, ...attrs } = node.attrs;
    void _head;
    // Joined, it left the rule they share to the heading.
    return { ...node, attrs: { ...attrs, rule: attrs.rule ?? ownRule(head) } };
  });
  return isChanged ? { ...doc, content } : doc;
}
