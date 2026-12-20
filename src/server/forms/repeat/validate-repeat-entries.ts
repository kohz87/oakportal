import { singaporeLocalMoment } from "@/lib/time/singapore-local-moment";
import type { AnswerField } from "@/server/forms/answer-types";
import { isAnswerable } from "@/server/forms/answerable-types";
import { validateFieldAnswer } from "@/server/forms/validate-field-answer";
import { blankEntryValue } from "./blank-entry-value";
import { countEntries } from "./count-entries";
import { entryContext } from "./entry-context";
import { entryFieldKey } from "./entry-field-key";
import { ENTRY_HARD_MAX } from "./entry-hard-max";
import { isRepeatUnsupported } from "./is-repeat-unsupported";
import { pruneEntryAnswers } from "./prune-entry-answers";
import { readEntryValue } from "./read-entry-value";
import { readRepeatSections } from "./read-repeat-sections";
import { draftSlotValue } from "./draft-slot-value";
import { isStoredIdSlot } from "./is-stored-id-slot";

export interface RepeatValidation {
  values: Record<string, unknown[]>;
  errors: Record<string, string[]>;
}

// Validates every visible repeating section entry by entry in submit or draft mode.
export function validateRepeatEntries(
  fields: readonly AnswerField[],
  shown: Record<string, unknown>,
  options: { mode: "submit" | "draft"; hiddenKeys: ReadonlySet<string>; carried?: Record<string, unknown> },
): RepeatValidation {
  const sections = readRepeatSections(fields);
  const today = singaporeLocalMoment(new Date()).slice(0, 10);
  const submit = options.mode === "submit";
  const allFields = [...fields];
  const values: Record<string, unknown[]> = {};
  const errors: Record<string, string[]> = {};

  for (const section of sections) {
    if (options.hiddenKeys.has(section.start.key)) continue;

    const members = section.fields.filter((member) => isAnswerable(member.type) && !isRepeatUnsupported(member.type));
    if (members.length === 0) continue;

    const entries = Math.min(ENTRY_HARD_MAX, countEntries(section, shown));
    const { hidden } = pruneEntryAnswers(section, shown, entries);

    if (submit) {
      const { minItems, maxItems } = section.settings;
      if (entries < minItems) {
        errors[section.start.key] = [minItems === 1 ? "Add at least 1 entry." : `Add at least ${minItems} entries.`];
      } else if (maxItems !== null && entries > maxItems) {
        errors[section.start.key] = [maxItems === 1 ? "You can add up to 1 entry." : `You can add up to ${maxItems} entries.`];
      }
    }

    for (const member of members) values[member.key] = [];

    for (let entry = 0; entry < entries; entry += 1) {
      const answers = entryContext(section, shown, entry);
      for (const member of members) {
        const entryKey = entryFieldKey(member.key, entry);
        if (hidden.has(entryKey)) {
          values[member.key]!.push(blankEntryValue(member.type));
          continue;
        }

        const raw = readEntryValue(member.type, shown[member.key], entry);
        // An ID number already kept on the draft counts as answered: the page never shows it back, so the slot is not blank.
        if (member.isIdNumber && isStoredIdSlot(raw)) {
          values[member.key]!.push(raw);
          continue;
        }
        const result = validateFieldAnswer(member, raw, {
          answers,
          fields: allFields,
          today,
          partial: options.mode === "draft",
        });

        if (submit) {
          if (result.error !== null) {
            if (!member.isReadOnly) errors[entryKey] = [result.error];
            values[member.key]!.push(blankEntryValue(member.type));
          } else {
            values[member.key]!.push(result.value ?? blankEntryValue(member.type));
          }
          continue;
        }

        const carriedSlot = readEntryValue(member.type, options.carried?.[member.key], entry);
        values[member.key]!.push(draftSlotValue(member, raw, result, carriedSlot));
      }
    }
  }

  return { values, errors };
}
