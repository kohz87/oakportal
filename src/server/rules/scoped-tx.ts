import type { getScopedDb } from "@/lib/db/scoped";

// The transaction (or scoped client) type that rule helpers accept, so they can run in or outside a transaction.
export type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];
