import { ValidationError } from "@/lib/errors";
import { loadSignInConnector } from "./load-sign-in-connector";

// A session opened with Microsoft can only move into a workspace that has switched Microsoft sign-in on: another workspace's switch
// does not vouch for the person there. Throws a ValidationError with a plain message otherwise.
export async function assertMicrosoftMayEnter(workspaceId: string): Promise<void> {
  const loaded = await loadSignInConnector();
  if (loaded.ok && loaded.connector.workspaceIds.includes(workspaceId)) return;
  throw new ValidationError("Sign in with your password to open that workspace.");
}
