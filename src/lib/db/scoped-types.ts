import type { getScopedDb } from "@/lib/db/scoped";

// Type helpers for input given to the scoped client. The workspace is injected by the
// scoped client, so callers must not pass it.

// The transaction client that callbacks of getScopedDb(ctx).$transaction receive. Helpers that take part in a
// transaction use this one type (it replaced a copy in each server module).
export type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];
