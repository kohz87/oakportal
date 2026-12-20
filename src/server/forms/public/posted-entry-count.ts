import { ENTRY_HARD_MAX } from "@/server/forms/repeat/entry-hard-max";
import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import type { PublicFormField } from "./public-form-view";

// The entry count the page posted for a section (repeat:<start key>), clamped to 0..50. Null when the post has none (a post that
// does not carry the section at all, such as another page's): then nothing is read for it, so nothing already saved is replaced.
export function postedEntryCount(form: FormData, section: RepeatSection<PublicFormField>): number | null {
  const raw = form.get("repeat:" + section.start.key);
  if (typeof raw !== "string" || !/^\d+$/.test(raw.trim())) return null;
  return Math.min(ENTRY_HARD_MAX, parseInt(raw.trim(), 10));
}
