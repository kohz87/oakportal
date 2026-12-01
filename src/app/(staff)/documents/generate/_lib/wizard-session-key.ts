// Where one person's batch is kept in the browser: a key per person and workspace, so someone else signing in on the same
// browser tab, or the same person in another workspace, never sees it. The scope is "userId:workspaceId", set by the server.
export const WIZARD_SESSION_PREFIX = "oakportal.generate-wizard.";

export function wizardSessionKey(scope: string): string {
  return WIZARD_SESSION_PREFIX + scope;
}
