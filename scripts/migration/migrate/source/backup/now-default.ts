import type { ColumnDefault } from "./migration-change";

// The default of an added column that is CURRENT_TIMESTAMP or now(): rows that existed get the time of the migration, which for
// an import is the time of the import.
export const NOW_DEFAULT: ColumnDefault = { $now: true };
