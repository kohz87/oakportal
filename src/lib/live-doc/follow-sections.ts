import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { SIGNED_TEXT_ID } from "@/lib/templates/sections/signed-text-id";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { carryTypedResolutions } from "./carry-typed-resolutions";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import { ownSectionWords } from "./own-section-words";
import { copyOwner } from "./people/copy-owner";
import { followParkedCopies } from "./people/follow-parked-copies";
import { sameJson } from "./same-json";
import { arrangeLive } from "./sections/arrange-live";
import { baseSectionIds } from "./sections/base-section-ids";
import { wrapWholeText } from "./sections/wrap-whole-text";

// The document somebody wrote in (mine) with the sections the answers give it now (fresh), in their order: one that is in both keeps the words it has in mine, wherever it stands now, one that is
// new comes as it is made, and one that was taken out is gone. Only what belongs to this document may come and go: its resolutions and the sections added to it. What was written in the template's
// place for resolutions goes into the resolution made of it (carry-typed-resolutions.ts). An added section whose settings or name changed, or that repeats other words now, is as it is made with the
// words it has in mine (own-section-words.ts); so is a repeated section of the template that prints other wording of the library now. As it is when nothing of that differs, when another section came or went (then the template changed), or when
// something written there has nowhere to go.
export function followSections(written: LiveDocument, fresh: LiveDocument): LiveDocument {
  const mine = fresh.state.sectionOrder.length > 0 ? wrapWholeText(written, Object.hasOwn(fresh.state.sections, SIGNED_TEXT_ID)) : written;
  const [had, wanted] = [baseSectionIds(mine.state), baseSectionIds(fresh.state)];
  const [hadNodes, freshNodes] = [mine, fresh].map((live) => new Map(liveSectionNodes(live).map((node) => [node.attrs.id, node]))) as [Map<string, SectionNode>, Map<string, SectionNode>];
  const isFor = (attrs: SectionNode["attrs"]) => attrs.repeat === "resolutions" || attrs.rule?.field === SUBJECT_LINE_KEY;
  // Whether it may come and go with the answers of the document.
  const isOwn = (id: string, nodes: Map<string, SectionNode>) => isResolutionSection(id) || isAddedSection(id) || isFor(nodes.get(id)!.attrs);
  const others = (ids: string[], nodes: Map<string, SectionNode>) => ids.filter((id) => !isOwn(id, nodes)).sort();
  if (!sameJson(others(had, hadNodes), others(wanted, freshNodes))) return written;
  // One of its own with other settings is another section by the same id, or an added one that changed (changed).
  const kept = new Set(wanted.filter((id) => had.includes(id) && (!isOwn(id, freshNodes) || sameJson(hadNodes.get(id)!.attrs, freshNodes.get(id)!.attrs))));
  const pattern = (live: LiveDocument, id: string) => live.state.sections[id]!.pattern;
  const changed = wanted.filter((id) => had.includes(id) && (isAddedSection(id) || kept.has(id)) && !(kept.has(id) && sameJson(pattern(mine, id), pattern(fresh, id))));
  for (const id of changed) kept.delete(id);
  if (kept.size === had.length && had.join() === wanted.join()) return written;
  const carried = had.some((id) => !kept.has(id) && isFor(hadNodes.get(id)!.attrs)) ? carryTypedResolutions(mine, fresh) : new Map<string, TiptapNode[]>();
  if (!carried) return written;
  for (const id of changed) {
    const words = ownSectionWords(mine, fresh, id);
    if (!words) return written;
    for (const [one, content] of words) carried.set(one, content);
  }
  const removedPeople = followParkedCopies(mine.state, fresh.state, changed);
  if (!removedPeople) return written;
  const texts = { mine: listSections(mine.doc), fresh: listSections(fresh.doc) };
  const sections: LiveDocument["state"]["sections"] = {};
  const content: SectionNode[] = [];
  const take = (from: LiveDocument, nodes: SectionNode[], isWanted: (base: string) => boolean) => {
    const ids = new Set(from.state.sectionOrder.filter((id) => isWanted(copyOwner(from.state, id)?.pattern.attrs.id ?? id)));
    const put = (node: SectionNode): SectionNode => (from === fresh && carried.has(node.attrs.id) ? { ...node, content: carried.get(node.attrs.id)! } : node);
    for (const id of ids) {
      const section = from.state.sections[id]!;
      sections[id] = section.parked ? { ...section, parked: put(section.parked) } : section;
    }
    content.push(...nodes.filter((node) => ids.has(node.attrs.id)).map(put));
  };
  // Its copies are of the people it was written for: whoever came or went since is settled by whoever asks (refill-live.ts).
  take(mine, texts.mine, (id) => kept.has(id));
  take(fresh, texts.fresh, (id) => !kept.has(id));
  // A section that is new may be the first text here with a font of its own.
  const attrs = fresh.doc.attrs || mine.doc.attrs ? { ...fresh.doc.attrs, ...mine.doc.attrs } : undefined;
  const listed = <T,>(lists: Readonly<Record<string, T>>) => Object.fromEntries(Object.entries(lists).filter(([list]) => Object.hasOwn(fresh.state.people, list)));
  return arrangeLive(
    {
      doc: { ...mine.doc, ...(attrs ? { attrs } : {}), content },
      state: {
        ...mine.state,
        sections,
        sectionOrder: Object.keys(sections),
        fieldOrder: fresh.state.fieldOrder,
        fields: Object.fromEntries(fresh.state.fieldOrder.map((key) => [key, Object.hasOwn(mine.state.fields, key) ? mine.state.fields[key]! : fresh.state.fields[key]!])),
        people: { ...fresh.state.people, ...listed(mine.state.people) },
        removedPeople: listed(removedPeople),
      },
    },
    wanted,
  );
}
