import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import { copyOwner } from "./people/copy-owner";
import { liveListName } from "./people/live-list-name";
import { makePersonCopy } from "./people/make-person-copy";
import { sameJson } from "./same-json";

// The words of one section that was added to a document (mine), for the same section as the library or its own settings have it now (fresh), by the id of the section or of each person's copy. Words
// nobody can tell from the library's older ones stay too; a person's copy nobody wrote in is the new one. Null when something written there has no place any more: the section repeats for
// others now, or not at all, or a person has no copy.
export function ownSectionWords(mine: LiveDocument, fresh: LiveDocument, id: string): Map<string, TiptapNode[]> | null {
  const node = (live: LiveDocument) => liveSectionNodes(live).find(({ attrs }) => attrs.id === id)!;
  const [was, now] = [node(mine), node(fresh)];
  const words = (one: SectionNode) => one.content ?? [];
  const copies = liveSectionNodes(mine).flatMap((copy) => {
    const owner = copyOwner(mine.state, copy.attrs.id);
    return owner?.pattern.attrs.id === id && !sameJson(words(copy), makePersonCopy(owner.pattern, owner.person)?.content ?? []) ? [copy] : [];
  });
  const list = liveListName(was.attrs);
  if (list !== liveListName(now.attrs)) return copies.length === 0 && (list !== null || sameJson(words(was), words(now))) ? new Map() : null;
  if (list === null) return new Map([[id, words(was)]]);
  return copies.every(({ attrs }) => Object.hasOwn(fresh.state.sections, attrs.id)) ? new Map(copies.map((copy) => [copy.attrs.id, words(copy)])) : null;
}
