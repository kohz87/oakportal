import type { getScopedDb } from "@/lib/db/scoped";

// The transaction client that callbacks of getScopedDb(ctx).$transaction receive.
export type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];
