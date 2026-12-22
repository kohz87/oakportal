import { countNoun } from "@/lib/labels/count-noun";
import type { LiveDocument } from "./live-document";
import { sameJson } from "./same-json";

export type LiveChange = { fields: string[]; people: number; on: string[]; off: string[]; text: boolean; summary: string };

// What an edit changed, for the audit and History: counts, field keys and section ids, never a value, a name or the wording.
export function liveChangeSummary(before: LiveDocument, after: LiveDocument): LiveChange {
  // Another ID number may read the same once masked.
  const changed = (now: { value: string; idKey?: string | null }, old?: { value: string; idKey?: string | null }) => now.value !== old?.value || (now.idKey ?? null) !== (old.idKey ?? null);
  const fields = after.state.fieldOrder.filter((key) => changed(after.state.fields[key]!, before.state.fields[key]));
  const people = Object.entries(after.state.people).flatMap(([list, all]) =>
    all.flatMap((one, i) => Object.entries(one.fields).filter(([key, field]) => changed(field, before.state.people[list]?.[i]?.fields[key]))),
  ).length;
  const moved = (on: boolean) => after.state.sectionOrder.filter((id) => after.state.sections[id]!.on === on && before.state.sections[id]?.on === !on);
  const [on, off] = [moved(true), moved(false)];
  const textOf = ({ doc, state }: LiveDocument, id: string | null) => (id === null ? doc.content : (state.sections[id]?.parked ?? doc.content?.find((node) => node.attrs?.id === id)));
  const parts = after.state.sectionOrder.length > 0 ? after.state.sectionOrder : [null];
  const text = parts.some((id) => !sameJson(textOf(before, id), textOf(after, id)));
  const said = [
    fields.length + people > 0 ? "changed " + countNoun(fields.length + people, "field") : "",
    on.length > 0 ? "turned on " + countNoun(on.length, "section") : "",
    off.length > 0 ? "turned off " + countNoun(off.length, "section") : "",
    text ? "edited the text" : "",
  ].filter(Boolean).join(", ") || "saved without changes";
  return { fields, people, on, off, text, summary: said[0]!.toUpperCase() + said.slice(1) };
}
