export const COMBO_LIST_LIMIT = 50;

// The choices a search box lists: those whose wording holds every typed word, in any order (so a code or a few words of an
// activity both find it). An empty search lists them all. At most `limit` are returned; `more` is how many were left out.
export function filterComboOptions<T extends { label: string }>(options: readonly T[], query: string, limit = COMBO_LIST_LIMIT): { shown: T[]; more: number } {
  const words = query.toLowerCase().split(/\s+/).filter((word) => word.length > 0);
  const matches = words.length === 0 ? options : options.filter((option) => words.every((word) => option.label.toLowerCase().includes(word)));
  return { shown: matches.slice(0, limit), more: Math.max(0, matches.length - limit) };
}
