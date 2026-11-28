import type { getScopedDb } from "@/lib/db/scoped";

// Type helpers for input given to the scoped client. The workspace is injected by the
// scoped client, so callers must not pass it.

// Create input for a business model: no workspace id, no workspace relation.
export type ScopedCreateData<T> = Omit<T, "workspaceId" | "workspace">;

// Input with only the workspace id removed (for example a relation-carrying shape).
export type WithoutWorkspace<T> = Omit<T, "workspaceId">;

// The transaction client that callbacks of getScopedDb(ctx).$transaction receive. Helpers that take part in a
// transaction use this one type (it replaced a copy in each server module).
export type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];
