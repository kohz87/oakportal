// The process's remembered answer for the sign-in pages (see readSignInMailOn); null when there is none.
export const signInMailCache: { entry: { on: boolean; at: number } | null } = { entry: null };
