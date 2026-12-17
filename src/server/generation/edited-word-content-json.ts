// The content record of a Word document after its Word file is edited in the app: the engine mark is dropped (the text is no longer the
// imported file) and the oakDoc record stays, so the template and the filling keep working.
export function editedWordContentJson(contentJson: unknown): Record<string, unknown> {
  const base: Record<string, unknown> =
    typeof contentJson === "object" && contentJson !== null && !Array.isArray(contentJson) ? { ...(contentJson as Record<string, unknown>) } : {};
  delete base.documentEngine;
  if (typeof base.oakDoc !== "object" || base.oakDoc === null || Array.isArray(base.oakDoc)) base.oakDoc = {};
  return base;
}
