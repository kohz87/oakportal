import type { PillTone } from "./Pill";
import { statusLabel } from "./statusLabel";

// Status word -> pill tone, mirrored from the mockup's `tone` map.
const TONE_ENTRIES: [string, PillTone][] = [
  ["Filed", "green"],
  ["Completed", "green"],
  ["Approved", "green"],
  ["Active", "green"],
  ["Finalised", "green"],
  ["Finalised", "green"],
  ["Signed", "green"],
  ["billed", "green"],
  ["Published", "green"],
  ["Clear", "green"],
  ["Live", "green"],
  ["In progress", "blue"],
  ["Processing", "blue"],
  ["Viewed", "blue"],
  ["upcoming", "blue"],
  ["open", "blue"],
  ["To be confirmed", "blue"],
  ["Sent", "amber"],
  ["Waiting", "amber"],
  ["Pending filing", "amber"],
  ["Pending review", "amber"],
  ["Filed, not read", "grey"],
  ["Notified", "amber"],
  ["Link ready", "amber"],
  ["due", "amber"],
  ["Paused", "amber"],
  ["Invited", "amber"],
  ["Possible match", "amber"],
  ["Queued", "grey"],
  ["Draft", "grey"],
  ["Ended", "grey"],
  ["Archived", "grey"],
  ["Voided", "grey"],
  ["Expired", "grey"],
  ["waived", "grey"],
  ["Not started", "grey"],
  ["Not run", "grey"],
  ["Failed", "red"],
  ["Declined", "red"],
  ["Match", "red"],
  ["Overdue", "red"],
  ["overdue", "red"],
];

const TONES = new Map<string, PillTone>(TONE_ENTRIES);

export function statusTone(status: string): PillTone {
  return TONES.get(status) ?? TONES.get(statusLabel(status)) ?? "grey";
}
