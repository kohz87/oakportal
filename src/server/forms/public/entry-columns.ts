import { blankEntryValue } from "@/server/forms/repeat/blank-entry-value";
import { readEntryValue } from "@/server/forms/repeat/read-entry-value";
import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import { columnMembers } from "./column-members";
import type { PublicFormField } from "./public-form-view";

// Each answerable member's answers as a column of exactly `count` slots, so an add or a remove keeps every question in step.
export function entryColumns(section: RepeatSection<PublicFormField>, answers: Record<string, unknown>, count: number): Record<string, unknown[]> {
  const columns: Record<string, unknown[]> = {};
  for (const member of columnMembers(section)) {
    columns[member.key] = Array.from({ length: count }, (_, entry) => {
      const value = readEntryValue(member.type, answers[member.key], entry);
      return value === undefined || value === null ? blankEntryValue(member.type) : value;
    });
  }
  return columns;
}
