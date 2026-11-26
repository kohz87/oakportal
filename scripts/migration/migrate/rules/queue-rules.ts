import type { FieldRule } from "../engine/types";
import { isUnfinishedStatus } from "./is-unfinished-status";

export const NOT_SENT_NOTE = "Migrated from Oakcloud while unfinished; it will not be sent or retried.";

// Rules for a queue-like table (email deliveries, SharePoint filings): unfinished rows become FAILED_PERMANENT with a
// note, and every claim and lease field is cleared, so no job selects the row. Finished rows keep their status.
export function queueRules(errorField: string): FieldRule[] {
  return [
    { to: "status", transform: (v) => (isUnfinishedStatus(v) ? "FAILED_PERMANENT" : v) },
    { to: errorField, from: "status", transform: (_v, row) => (isUnfinishedStatus(row.status) ? NOT_SENT_NOTE : row[errorField]) },
    { to: "claimedAt", transform: () => null },
    { to: "leaseExpiresAt", transform: () => null },
    { to: "claimToken", transform: () => null },
  ];
}
