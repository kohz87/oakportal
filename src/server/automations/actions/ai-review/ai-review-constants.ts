// How long one AI review call may take. The runner does one step at a time for all workspaces, so a provider that hangs must not hold it.
export const AI_REVIEW_TIMEOUT_MS = 120 * 1000;
