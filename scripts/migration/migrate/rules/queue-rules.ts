import type { FieldRule } from "../engine/types";
import { isUnfinishedStatus } from "./is-unfinished-status";

export const NOT_SENT_NOTE = "Migrated from Oakcloud while unfinished; it will not be sent or retried.";

// Rules for a queue-like table (email deliveries, SharePoint filings): unfinished rows become FAILED_PERMANENT with a
// note, and every claim and lease field is cleared, so no job selects the row. Finished rows keep their status.
// `isHistory` says which statuses become history; the default is the unfinished ones. SharePoint filings use "everything but COMPLETED": a stuck filing
// from Oakcloud (REVIEW_REQUIRED, FAILED_PERMANENT) must not be listed or retried either, so it gets the note too.
export function queueRules(errorField: string, isHistory: (status: unknown) => boolean = isUnfinishedStatus): FieldRule[] {
  return [
    { to: "status", transform: (v) => (isHistory(v) ? "FAILED_PERMANENT" : v) },
    { to: errorField, from: "status", transform: (_v, row) => (isHistory(row.status) ? NOT_SENT_NOTE : row[errorField]) },
    { to: "claimedAt", transform: () => null },
    { to: "leaseExpiresAt", transform: () => null },
    { to: "claimToken", transform: () => null },
  ];
}
