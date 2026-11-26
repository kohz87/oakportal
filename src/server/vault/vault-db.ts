import type { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/server/companies/scoped-tx";

// The scoped client, or the scoped transaction client inside a write. Helpers accept either.
export type VaultDb = ReturnType<typeof getScopedDb> | ScopedTx;
