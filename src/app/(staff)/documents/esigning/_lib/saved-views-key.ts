// Saved views live in the browser's own storage (the same place column choices are kept), one list per person
// and workspace. They are never sent to the server.
export function savedViewsKey(workspaceId: string, userId: string): string {
  return "oakportal.esigning.views." + workspaceId + "." + userId;
}
