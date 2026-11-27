// Saved views live in the browser's own storage (where column choices are kept), one list per person and workspace.
// They are never sent to the server.
export function companySavedViewsKey(workspaceId: string, userId: string): string {
  return "oakportal.companies.views." + workspaceId + "." + userId;
}
