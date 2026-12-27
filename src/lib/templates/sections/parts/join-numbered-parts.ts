import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { holdsSignPlace } from "@/lib/templates/signatures/holds-sign-place";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isSectionNode } from "../is-section-node";
import type { SectionNode } from "../sectioned-doc-schema";
import { leadsOn } from "./leads-on";
import { ownRule } from "./own-rule";

// A template in which a numbered section and what stands under its heading are one section of the list, as it should have been stored: the heading prints once, and what is under it for each person.
// Two are joined when they were made from one resolution (preset-as-sections.ts gave them the ids "x" and "x-1") and the words never print without the heading, or when a numbered section that only leads on is directly followed by one without a number that
// repeats for people, starts and is switched the same way, and is not where they sign. Nothing else is, and no word, id or place changes, so it prints the same. The given document when there is nothing
// to join, so it can be done any number of times.
export function joinNumberedParts<T extends TiptapNode>(doc: T): T {
  let head: SectionNode | null = null;
  // The list of the part before, which others for the same people may follow.
  let list: string | null = null;
  let isJoined = false;
  const content: TiptapNode[] = [];
  for (const node of doc.content ?? []) {
    content.push(node);
    if (!isSectionNode(node)) {
      head = null;
      continue;
    }
    const { attrs } = node;
    if (attrs.partOf) {
      if (head?.attrs.id !== attrs.partOf) head = null;
      list = repeatListTag(attrs);
      continue;
    }
    if (head && !attrs.numbered) {
      const above = head.attrs;
      const isMade = /^resolution\d*_/.test(above.id) && attrs.id.startsWith(above.id + "-") && /^-\d+$/.test(attrs.id.slice(above.id.length));
      const same = attrs.use === above.use && JSON.stringify(ownRule(attrs)) === JSON.stringify(ownRule(above));
      // Under a heading that always starts on, a part may come and go by a rule of its own.
      const mayGo = ownRule(attrs) !== null && ownRule(above) === null && above.use !== "off";
      const isForPeople = attrs.repeat !== null && attrs.repeat !== "resolutions" && !attrs.pageBreakBefore && !holdsSignPlace(node);
      const follows = isForPeople && same && (list === null ? leadsOn(head) : list === repeatListTag(attrs));
      if (follows || (isMade && (same || mayGo))) {
        isJoined = true;
        list = repeatListTag(attrs);
        content[content.length - 1] = { ...node, attrs: { ...attrs, ...(same && ownRule(attrs) ? { rule: null } : {}), partOf: above.id } };
        continue;
      }
    }
    head = attrs.numbered && attrs.repeat === null ? node : null;
    list = null;
  }
  return isJoined ? { ...doc, content } : doc;
}
