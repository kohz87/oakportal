import { blankEntryValue } from "@/server/forms/repeat/blank-entry-value";
import { countEntries } from "@/server/forms/repeat/count-entries";
import { ENTRY_HARD_MAX } from "@/server/forms/repeat/entry-hard-max";
import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import { shiftPersonChoices } from "./shift-person-choices";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { textDefaultOf } from "./text-default-of";
import { defaultAnswerOf } from "./default-answer-of";
import { columnMembers } from "./column-members";
import { entryColumns } from "./entry-columns";
import type { PublicFormField } from "./public-form-view";

export type EntriesChange = { kind: "add"; startKey: string } | { kind: "remove"; startKey: string; index: number };

export interface EntriesChangeResult {
  answers: Record<string, unknown>;
  applied: boolean;
  section: RepeatSection<PublicFormField> | null;
  newIndex: number | null;
}

// Adds an entry to, or removes one from, a repeating section of the answers. An add or a remove that is out of bounds
// changes nothing. Returns a copy: the answers passed in are never changed.
export function applyEntriesChange(
  answers: Record<string, unknown>,
  sections: readonly RepeatSection<PublicFormField>[],
  change: EntriesChange,
  fields: readonly PublicFormField[] = [],
): EntriesChangeResult {
  const section = sections.find((candidate) => candidate.start.key === change.startKey) ?? null;
  if (!section) return { answers: { ...answers }, applied: false, section: null, newIndex: null };
  const count = Math.max(section.settings.minItems, Math.min(ENTRY_HARD_MAX, countEntries(section, answers)));
  const unchanged: EntriesChangeResult = { answers: { ...answers }, applied: false, section, newIndex: null };

  if (change.kind === "add") {
    if (count >= (section.settings.maxItems ?? ENTRY_HARD_MAX)) return unchanged;
    const next = entryColumns(section, answers, count);
    for (const member of columnMembers(section)) next[member.key]!.push(defaultAnswerOf(member) ?? textDefaultOf(member, singaporeDayKey(new Date())) ?? blankEntryValue(member.type));
    return { answers: { ...answers, ...next }, applied: true, section, newIndex: count };
  }

  if (count <= section.settings.minItems || change.index < 0 || change.index >= count) return unchanged;
  const next = entryColumns(section, answers, count);
  for (const member of columnMembers(section)) next[member.key]!.splice(change.index, 1);
  const moved = shiftPersonChoices({ ...answers, ...next }, section, change.index, fields);
  return { answers: moved, applied: true, section, newIndex: null };
}
