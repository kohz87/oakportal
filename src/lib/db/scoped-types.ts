// Type helpers for input given to the scoped client. The workspace is injected by the
// scoped client, so callers must not pass it.

// Create input for a business model: no workspace id, no workspace relation.
export type ScopedCreateData<T> = Omit<T, "workspaceId" | "workspace">;

// Input with only the workspace id removed (for example a relation-carrying shape).
export type WithoutWorkspace<T> = Omit<T, "workspaceId">;
