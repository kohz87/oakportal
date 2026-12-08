// The note the Oakcloud migration writes on a filing that was unfinished there (scripts/migration/migrate/rules/queue-rules.ts): such a row is history,
// kept as FAILED_PERMANENT so no job picks it up. It is not shown in the filing list and cannot be retried.
export const MIGRATED_FILING_NOTE_START = "Migrated from Oakcloud";
