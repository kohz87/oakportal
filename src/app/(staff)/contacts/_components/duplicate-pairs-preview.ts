// How many pairs the Review duplicates dialog on /contacts carries. The page /contacts/duplicates lists them all.
export const DUPLICATES_PREVIEW_LIMIT = 50;

// The first pairs for the dialog, and how many more the page holds.
export function duplicatePairsPreview<T>(pairs: readonly T[], limit: number = DUPLICATES_PREVIEW_LIMIT): { shown: T[]; more: number } {
  return { shown: pairs.slice(0, limit), more: Math.max(0, pairs.length - limit) };
}
