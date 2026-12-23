export type ShownDraft = { id: string; title: string; revision: number | null };

// The documents that are not as the page made or last showed them: written in, renamed, made from something else, or not shown at all. They are looked at before anything goes out.
export function changedDrafts(documents: readonly { id: string; title: string; revision: number }[], shown: readonly ShownDraft[]): { id: string; title: string; revision: number }[] {
  return documents
    .filter((one) => !shown.some(({ id, title, revision }) => id === one.id && title === one.title && revision === one.revision))
    .map(({ id, title, revision }) => ({ id, title, revision }));
}
