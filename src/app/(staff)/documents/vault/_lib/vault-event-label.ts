import { humanizeEnum } from "@/lib/labels/humanize-enum";

const LABEL_BY_EVENT: Record<string, string> = {
  UPLOADED: "Uploaded",
  DUPLICATE_SUSPECTED: "Flagged as a possible duplicate",
  DUPLICATE_DECIDED: "Duplicate decision recorded",
  UPDATED: "Details changed",
  COMPANY_CHANGED: "Company changed",
  TAG_ADDED: "Tag added",
  TAG_REMOVED: "Tag removed",
  LINKED: "Linked to another document",
  UNLINKED: "Link removed",
  FILED_NOT_READ: "Filed without reading",
  MOVED_BACK_TO_REVIEW: "Moved back to review",
  DELETED: "Moved to the bin",
  RESTORED: "Restored from the bin",
  SPLIT: "Split into separate documents",
  SPLIT_FROM: "Made by splitting another document",
};

// The history line for an event type. Unknown types read as plain words.
export function vaultEventLabel(eventType: string): string {
  return LABEL_BY_EVENT[eventType] ?? humanizeEnum(eventType);
}
