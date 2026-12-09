import { loadSignInWorkspaces } from "./load-sign-in-workspaces";

// Whether a session opened with Microsoft may still be used: the person still has a Microsoft account linked, and Microsoft sign-in is still on
// for the workspace the session is in (the connector on, "Let staff sign in" on, the workspace active). A password session never asks.
// A workspace the kept answer does not list is looked up fresh once before refusing, so a session opened just after a switch was turned on is not
// refused for up to 30 seconds; a workspace the kept answer lists stays allowed until it expires.
export async function microsoftSessionAllowed(workspaceId: string, microsoftLinked: boolean): Promise<boolean> {
  if (!microsoftLinked) return false;
  if ((await loadSignInWorkspaces()).includes(workspaceId)) return true;
  return (await loadSignInWorkspaces(Date.now(), true)).includes(workspaceId);
}
