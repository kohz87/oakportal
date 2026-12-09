import { loadSignInConnector } from "./load-sign-in-connector";
import { SIGN_IN_WORKSPACES_TTL_MS, signInWorkspacesCache } from "./sign-in-workspaces-cache";

// The workspaces where Microsoft sign-in is on right now (none when it is off or set up differently in two workspaces). Read for every request of a
// Microsoft session, and reading decrypts every connector, so the answer is kept in memory for a short while. A switch turned off is felt within
// that time; only ids are kept, never a secret. `fresh` skips the kept answer (and replaces it), for a workspace the kept answer does not list.
export async function loadSignInWorkspaces(now: number = Date.now(), fresh: boolean = false): Promise<string[]> {
  const cache = signInWorkspacesCache;
  if (!fresh && cache.workspaceIds !== null && now - cache.readAt < SIGN_IN_WORKSPACES_TTL_MS) return cache.workspaceIds;
  const loaded = await loadSignInConnector();
  cache.workspaceIds = loaded.ok ? loaded.connector.workspaceIds : [];
  cache.readAt = now;
  return cache.workspaceIds;
}
