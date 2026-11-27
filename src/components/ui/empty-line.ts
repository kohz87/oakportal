// The one-line empty text for lists: the title and the description as two sentences, never run together.
export function emptyLine(title: string, description?: string): string {
  if (!description) return title;
  return title.replace(/[\s.!?:;,]+$/, "") + ". " + description;
}
