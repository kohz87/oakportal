import type { FormField } from "@/generated/prisma/client";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { storedValueText } from "@/server/forms/repeat/stored-value-text";
import { resolveRepeatChoiceLabel } from "@/server/forms/repeat/resolve-repeat-choice-label";
import { countEntries } from "@/server/forms/repeat/count-entries";
import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import { hasEntryContent } from "@/server/forms/repeat/has-entry-content";
import { pruneEntryAnswers } from "@/server/forms/repeat/prune-entry-answers";
import { readEntryValue } from "@/server/forms/repeat/read-entry-value";
import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import { isStaticField } from "@/server/forms/public/static-field-types";

export interface RepeatEntryRow {
  key: string;
  label: string;
  value: string;
  /** A stored drawn signature as a data URL (PNG or JPEG), for a staff page or PDF that draws it; null otherwise. */
  signatureSrc: string | null;
  /** A small line under the answer, set by the page that shows it. */
  note?: string;
}

export interface RepeatEntryCard {
  number: number;
  title: string;
  rows: RepeatEntryRow[];
}

export interface RepeatEntries {
  section: RepeatSection<FormField>;
  title: string;
  entries: RepeatEntryCard[];
}

// The staff view of a repeating section: one card per stored entry, titled with the item label ("Director 2"). A question a
// rule hides in that entry is left out unless it has an answer. Plain text comes from the same helper as every other answer.
export function buildRepeatEntries(section: RepeatSection<FormField>, fields: readonly FormField[], answers: Record<string, unknown>): RepeatEntries {
  const count = countEntries(section, answers);
  const { hidden } = pruneEntryAnswers(section, answers, count);
  // A question the form refuses inside a section (upload, signature, name check) is still shown when an import stored an answer.
  const members = section.fields.filter((field) => !isStaticField(field.type) && field.type !== "HIDDEN");
  const itemLabel = section.settings.itemLabel ?? "Entry";
  const entries: RepeatEntryCard[] = [];
  for (let entry = 0; entry < count; entry++) {
    const rows: RepeatEntryRow[] = [];
    for (const member of members) {
      const raw = readEntryValue(member.type, answers[member.key], entry);
      if (hidden.has(entryFieldKey(member.key, entry)) && !hasEntryContent(raw)) continue;
      const named = member.type === "DROPDOWN" ? resolveRepeatChoiceLabel(member.validation, raw, answers) : null;
      const value = named ?? storedValueText(raw, member, fields);
      if (value.trim() === "") continue;
      rows.push({ key: member.key, label: member.label?.trim() ? member.label : member.key, value, signatureSrc: member.type === "SIGNATURE" ? (readSignatureImage(raw)?.dataUrl ?? null) : null });
    }
    if (rows.length > 0) entries.push({ number: entry + 1, title: itemLabel + " " + (entry + 1), rows });
  }
  return { section, title: section.start.label?.trim() ? section.start.label : "Entries", entries };
}
