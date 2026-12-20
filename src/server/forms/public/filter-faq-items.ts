export interface FaqFilter {
  visible: string[];
  open: string[];
}

// Which FAQ questions match a search. An empty (or blank) search shows every question and opens none: the caller
// restores each question's default state. Matching is case-insensitive and literal (no pattern syntax).
export function filterFaqItems(items: readonly { id: string; text: string }[], term: string): FaqFilter {
  const needle = term.trim().toLowerCase();
  if (needle === "") return { visible: items.map((item) => item.id), open: [] };
  const matches = items.filter((item) => item.text.toLowerCase().includes(needle)).map((item) => item.id);
  return { visible: matches, open: matches };
}
