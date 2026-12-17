import { humanizeEnum } from "@/lib/labels/humanize-enum";

// "meeting.venue", "meetingVenue" or "custom.agm_time" to "Meeting venue", "Meeting venue" and "AGM time", for field labels
// and category names. A leading "custom." (a value the batch asks for) is dropped; acronyms such as AGM stay in capitals.
export function fieldLabel(key: string): string {
  const spaced = key
    .replace(/^custom\./i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[._-]+/g, "_")
    .trim();
  return spaced ? humanizeEnum(spaced) : key;
}
