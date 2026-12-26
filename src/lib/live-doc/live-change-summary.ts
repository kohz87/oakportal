import { countNoun } from "@/lib/labels/count-noun";
import type { LiveDocument } from "./live-document";
import { copyOwner } from "./people/copy-owner";
import { baseSectionIds } from "./sections/base-section-ids";
import { sameJson } from "./same-json";

export type LiveChange = { fields: string[]; people: number; added: number; removed: number; on: string[]; off: string[]; sectionsAdded: number; sectionsRemoved: number; moved: boolean; text: boolean; summary: string };

// What an edit changed, for the audit and History: counts, field keys and section ids, never a value, a name or the wording.
export function liveChangeSummary(before: LiveDocument, after: LiveDocument): LiveChange {
  // Another ID number may read the same once masked.
  const changed = (now: { value: string; idKey?: string | null }, old?: { value: string; idKey?: string | null }) => now.value !== old?.value || (now.idKey ?? null) !== (old.idKey ?? null);
  const fields = after.state.fieldOrder.filter((key) => changed(after.state.fields[key]!, before.state.fields[key]));
  const everyone = ({ state }: LiveDocument) => Object.entries(state.people).flatMap(([list, all]) => all.map((one) => ({ id: list + "\n" + one.key, fields: one.fields })));
  const [were, are] = [everyone(before), everyone(after)];
  const people = are.flatMap((one) => {
    const old = were.find((other) => other.id === one.id);
    return old ? Object.entries(one.fields).filter(([key, field]) => changed(field, old.fields[key])) : [];
  }).length;
  const added = are.filter((one) => !were.some((other) => other.id === one.id)).length;
  const removed = were.filter((one) => !are.some((other) => other.id === one.id)).length;
  const moved = (on: boolean) => after.state.sectionOrder.filter((id) => after.state.sections[id]!.on === on && before.state.sections[id]?.on === !on && copyOwner(after.state, id) === null);
  const [on, off] = [moved(true), moved(false)];
  const [had, has] = [baseSectionIds(before.state), baseSectionIds(after.state)];
  const [sectionsAdded, sectionsRemoved] = [has.filter((id) => !had.includes(id)).length, had.filter((id) => !has.includes(id)).length];
  const isMoved = had.filter((id) => has.includes(id)).join() !== has.filter((id) => had.includes(id)).join();
  const textOf = ({ doc, state }: LiveDocument, id: string | null) => (id === null ? doc.content : (state.sections[id]?.parked ?? doc.content?.find((node) => node.attrs?.id === id)));
  // A copy that came or went with its person is no edit of the text.
  const parts = after.state.sectionOrder.length > 0 ? after.state.sectionOrder.filter((id) => Object.hasOwn(before.state.sections, id)) : [null];
  const text = parts.some((id) => !sameJson(textOf(before, id), textOf(after, id)));
  const said = [
    fields.length + people > 0 ? "changed " + countNoun(fields.length + people, "field") : "",
    added > 0 ? "added " + countNoun(added, "person", "people") : "",
    removed > 0 ? "took out " + countNoun(removed, "person", "people") : "",
    sectionsAdded > 0 ? "added " + countNoun(sectionsAdded, "section") : "",
    sectionsRemoved > 0 ? "removed " + countNoun(sectionsRemoved, "section") : "",
    isMoved ? "moved sections" : "",
    on.length > 0 ? "turned on " + countNoun(on.length, "section") : "",
    off.length > 0 ? "turned off " + countNoun(off.length, "section") : "",
    text ? "edited the text" : "",
    sameJson(before.state.agreement ?? null, after.state.agreement ?? null) ? "" : "read the agreement again",
  ].filter(Boolean).join(", ") || "saved without changes";
  return { fields, people, added, removed, on, off, sectionsAdded, sectionsRemoved, moved: isMoved, text, summary: said[0]!.toUpperCase() + said.slice(1) };
}
