import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import { SIGNED_TEXT_ID } from "@/lib/templates/sections/signed-text-id";
import type { LiveDocument } from "../live-document";
import { addLiveSections } from "./add-live-sections";
import { baseSectionIds } from "./base-section-ids";
import { keepSentParts } from "./keep-sent-parts";
import { removeLiveSections } from "./remove-live-sections";
import { wrapWholeText } from "./wrap-whole-text";

// The stored document (before) with the sections somebody added to it and without those they took out, as the edited one (after) has them, to compare the two. pieces: the sections the server made for
// this document; nothing else is ever added, so another new section in the edited one is still new, and is refused (find-live-change-problem.ts). Only a section that was added to the document leaves it.
export function joinSentSections(before: LiveDocument, after: LiveDocument, pieces: readonly LiveDocument[]): LiveDocument {
  const wanted = baseSectionIds(after.state);
  const start = wanted.length > 0 ? wrapWholeText(before, wanted.includes(SIGNED_TEXT_ID)) : before;
  const all = pieces.reduce((live, piece) => addLiveSections(live, piece, wanted), start);
  let live = removeLiveSections(all, baseSectionIds(all.state).filter((id) => isAddedSection(id) && !wanted.includes(id)), (list) => Object.hasOwn(after.state.people, list));
  // Undo goes back to the text without any section, as it was before the first was added.
  if (wanted.length === 0 && live.state.sectionOrder.length > 0 && live.state.sectionOrder.every((id) => /^text-\d+x*$/.test(id))) {
    live = { doc: { ...live.doc, content: live.doc.content!.flatMap((node) => node.content ?? []) }, state: { ...live.state, sections: {}, sectionOrder: [] } };
  }
  return pieces.length === 0 ? live : { doc: live.doc, state: keepSentParts(live.state, after.state, pieces) };
}
