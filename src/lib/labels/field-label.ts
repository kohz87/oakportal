import { humanizeEnum } from "@/lib/labels/humanize-enum";

// "meeting.venue", "meetingVenue" or "custom.agm_time" to "Meeting venue", "Meeting venue" and "AGM time", for field labels
// and category names. A leading "custom." (a value the batch asks for) is dropped; acronyms such as AGM stay in capitals.
// A word that comes twice in a row is said once ("agreement.agreementDate": "Agreement date").
export function fieldLabel(key: string): string {
  const spaced = key
    .replace(/^custom\./i, "")
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[._-]+/g, "_")
    .replace(/(^|_)([a-z]+)(?:_\2)+(?=_|$)/gi, "$1$2")
    .trim();
  return spaced ? humanizeEnum(spaced) : key;
}
