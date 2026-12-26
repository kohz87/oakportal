import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { sectionGroups } from "@/lib/live-doc/sections/section-groups";
import { liveSectionNodes } from "@/lib/live-doc/live-section-nodes";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { startResolutions } from "@/lib/templates/resolutions/start-resolutions";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import { newAddedId } from "@/lib/templates/sections/new-added-id";
import type { DocumentAt } from "./document-at";
import { documentAnswers } from "./document-answers";
import { ownAnswers } from "./own-answers";

// The resolutions given for a document whose template has no place for them, as sections of that document: after its last numbered one, else at the end. Null when they are more than headings and words
// (a subject line, one without a heading or words, one that is a section of the library), since something of them would be lost.
export function putInResolutions(state: Parameters<typeof documentAnswers>[0], at: DocumentAt, live: LiveDocument): { added: AddedSection[]; order: string[] } | null {
  const { subject, items } = startResolutions({ own: ownAnswers(state.own, at).resolutions, text: documentAnswers(state, at).masterValues[RESOLUTIONS_TEXT_KEY], preset: null });
  if (subject !== "" || items.length === 0) return null;
  const added = items.flatMap((item): AddedSection[] => (item.kind === "CUSTOM" && item.heading !== "" && item.heading.length <= 200 && item.body.trim() !== "" ? [{ id: newAddedId(), own: { name: item.heading, category: SECTION_KINDS.resolution.category, wording: item.body, use: item.on === false ? "off" : "on" } }] : []));
  if (added.length !== items.length || live.state.sectionOrder.length === 0) return null;
  const numbered = new Set(liveSectionNodes(live).flatMap(({ attrs }) => (attrs.numbered ? [attrs.id] : [])));
  const groups = sectionGroups(live.state);
  const last = groups.findLastIndex((group) => group.some((id) => numbered.has(id)));
  const place = last < 0 ? baseSectionIds(live.state).length : groups.slice(0, last + 1).flat().length;
  return { added, order: groups.flat().toSpliced(place, 0, ...added.map(({ id }) => id)) };
}
