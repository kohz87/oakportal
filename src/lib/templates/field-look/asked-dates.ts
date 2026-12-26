import type { PlaceholderEntry } from "@/lib/templates/placeholder-catalogue";

// The dates Insert field offers that somebody is asked for when a document is made (is-date-key.ts says why each is a date). Not in the catalogue: nothing fills them in.
export const ASKED_DATES: readonly Pick<PlaceholderEntry, "key" | "label">[] = [
  { key: "resolution.date", label: "Resolution date" },
  { key: "meeting.date", label: "Meeting date" },
  { key: "letter.date", label: "Letter date" },
];
