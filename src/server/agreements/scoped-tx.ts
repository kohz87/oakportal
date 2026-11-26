import type { getScopedDb } from "@/lib/db/scoped";

// The client a scoped interactive transaction receives. Agreement helpers that run inside a transaction use this type.
export type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];
