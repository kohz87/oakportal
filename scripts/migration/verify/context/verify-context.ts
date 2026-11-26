import type { MigrationContext } from "../../migrate/context/types";

// The migrator's context plus the verify-only display setting (--show-masked).
export type VerifyContext = MigrationContext & { showMasked: boolean };
