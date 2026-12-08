import { signInWorkspacesCache } from "@/server/auth/microsoft/sign-in-workspaces-cache";

// Makes the next Microsoft session read the sign-in settings again instead of the answer kept for 30 seconds.
export function clearSignInCache(): void {
  signInWorkspacesCache.workspaceIds = null;
  signInWorkspacesCache.readAt = 0;
}
