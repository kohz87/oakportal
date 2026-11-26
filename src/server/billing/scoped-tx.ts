import type { getScopedDb } from "@/lib/db/scoped";

// The transaction client of the workspace-scoped database; billing writes that must share a transaction take it.
export type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];
