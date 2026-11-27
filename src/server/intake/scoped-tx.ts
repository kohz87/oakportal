import type { getScopedDb } from "@/lib/db/scoped";

// The client a scoped interactive transaction receives. Intake helpers that take part in a transaction use this type.
export type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];
