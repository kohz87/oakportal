// The permissions a deadline reconcile run needs, as "resource:action" keys for makeSystemCtx.
export const DEADLINE_RECONCILE_GRANTS: readonly string[] = ["deadlines:create", "deadlines:update", "deadlines:read", "services:read"];
