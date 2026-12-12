import type { PillTone } from "@/components/ui";

const TONE_BY_LABEL: Record<string, PillTone> = {
  Queued: "grey",
  Processing: "blue",
  "Pending review": "amber",
  "Filed, not read": "grey",
  Failed: "red",
  Approved: "green",
  Split: "grey",
};

// Pill colour for a queue label. Unknown labels are grey.
export function queueStatusTone(label: string): PillTone {
  return TONE_BY_LABEL[label] ?? "grey";
}
