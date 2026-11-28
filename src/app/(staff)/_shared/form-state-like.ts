// The shape of a form result the summary helpers read. A looser view of ActionState, so forms with a richer state type
// (extra values, a plain object that starts empty) can pass theirs as it is.
export type FormStateLike = { ok?: boolean; error?: string; fieldErrors?: Record<string, string[]> } | null | undefined;
