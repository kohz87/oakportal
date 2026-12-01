// True for a template imported from Oakcloud as a Word file: its editor JSON holds an "oakDoc" record and no editor nodes.
// Oakportal cannot fill these in yet.
export function isOakDocTemplate(contentJson: unknown): boolean {
  if (typeof contentJson !== "object" || contentJson === null || Array.isArray(contentJson)) return false;
  const record = (contentJson as { oakDoc?: unknown }).oakDoc;
  return typeof record === "object" && record !== null && !Array.isArray(record);
}
