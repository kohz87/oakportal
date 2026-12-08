// The last answer of loadSignInWorkspaces and when it was read. Only workspace ids are kept here, never a secret.
export const signInWorkspacesCache: { readAt: number; workspaceIds: string[] | null } = { readAt: 0, workspaceIds: null };

/** How long a Microsoft session trusts the last look at the sign-in settings. */
export const SIGN_IN_WORKSPACES_TTL_MS = 30_000;
