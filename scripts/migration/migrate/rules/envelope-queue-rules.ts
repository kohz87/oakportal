import type { FieldRule } from "../engine/types";
import { isUnfinishedStatus } from "./is-unfinished-status";
import { NOT_SENT_NOTE } from "./queue-rules";

// An envelope is copied as history: its background work (PDF run, auto-filing) is cleared so no job restarts it, and its
// reminders are switched off so Oakportal never mails a signer on its own because of a migrated envelope (R19).
export const ENVELOPE_QUEUE_RULES: FieldRule[] = [
  { to: "autoFilingStatus", transform: (v) => (isUnfinishedStatus(v) ? "FAILED_PERMANENT" : v) },
  { to: "autoFilingError", from: "autoFilingStatus", transform: (_v, row) => (isUnfinishedStatus(row.autoFilingStatus) ? NOT_SENT_NOTE : row.autoFilingError) },
  { to: "autoFilingAvailableAt", transform: () => null },
  { to: "autoFilingClaimedAt", transform: () => null },
  { to: "autoFilingLeaseExpiresAt", transform: () => null },
  { to: "autoFilingClaimToken", transform: () => null },
  { to: "pdfGenerationStatus", transform: (v) => (v === "PENDING" || v === "PROCESSING" || v === "FAILED" ? null : v) },
  { to: "pdfGenerationClaimedAt", transform: () => null },
  { to: "pdfGenerationClaimId", transform: () => null },
  { to: "reminderStartDays", transform: () => null },
  { to: "reminderFrequencyDays", transform: () => null },
];
