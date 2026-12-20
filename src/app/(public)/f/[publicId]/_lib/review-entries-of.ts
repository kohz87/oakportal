import { countEntries } from "@/server/forms/repeat/count-entries";
import { isRepeatUnsupported } from "@/server/forms/repeat/is-repeat-unsupported";
import { readEntryValue } from "@/server/forms/repeat/read-entry-value";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { isStaticField } from "@/server/forms/public/static-field-types";
import { formatReviewValue } from "./format-review-value";
import type { ReviewEntry } from "./build-review-sections";

// The review lines of one page, in form order: each answerable question (not hidden by a rule) is one line, and each entry of a
// repeating section is one line of its own ("Director 2") holding that person's answers, read as the page reads them.
export function reviewEntriesOf(fields: readonly PublicFormField[], hidden: ReadonlySet<string>, answers: Record<string, unknown>, files: readonly DraftUpload[]): ReviewEntry[] {
  const sectionAt = new Map(readRepeatSections(fields).map((section) => [section.startIndex, section]));
  const entries: ReviewEntry[] = [];
  let index = 0;
  while (index < fields.length) {
    const section = sectionAt.get(index);
    if (section) {
      const members = section.fields.filter((member) => !hidden.has(member.key) && !isStaticField(member.type) && member.type !== "HIDDEN" && !isRepeatUnsupported(member.type));
      for (let entry = 0; entry < countEntries(section, answers); entry++) {
        const lines = members
          .map((member) => ({ label: member.label || "Untitled question", text: formatReviewValue(member, readEntryValue(member.type, answers[member.key], entry), [], answers) }))
          .filter((line) => line.text !== "")
          .map((line) => line.label + ": " + line.text);
        entries.push({ key: section.start.key + "#" + entry, label: (section.settings.itemLabel ?? "Entry") + " " + (entry + 1), value: lines.length > 0 ? lines.join("\n") : "Not provided", blank: lines.length === 0 });
      }
      index = section.endIndex;
      continue;
    }
    const field = fields[index]!;
    index += 1;
    if (hidden.has(field.key) || field.type === "HIDDEN" || isStaticField(field.type)) continue;
    const text = formatReviewValue(field, answers[field.key], files.filter((file) => file.fieldKey === field.key).map((file) => file.name), answers);
    entries.push({ key: field.key, label: field.label || "Untitled question", value: text || "Not provided", blank: text === "" });
  }
  return entries;
}
