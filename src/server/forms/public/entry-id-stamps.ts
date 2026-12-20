import { idStamp } from "@/server/forms/repeat/id-stamp";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { PublicFormField } from "./public-form-view";

// The stamp of the saved ID numbers of each repeating section, by section start key, for the page to post back (see idStamp).
export function entryIdStamps(fields: readonly PublicFormField[], draftAnswers: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(readRepeatSections(fields).map((section) => [section.start.key, idStamp(section, draftAnswers)]));
}
