// The id that ties a question's label to its control. Keys are plain words already; anything else becomes a dash.
export function publicFieldId(key: string): string {
  return "pf-" + key.replace(/[^A-Za-z0-9_-]/g, "-");
}
