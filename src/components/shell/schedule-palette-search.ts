import type { SearchExtraItem } from "./types";

/**
 * Runs one palette search after a short pause and hands the answer to `onResult` only while it is still the newest.
 * The returned function cancels it: a timer not yet fired never runs, and an answer that arrives late is dropped.
 */
export function schedulePaletteSearch(
  text: string,
  search: (query: string) => Promise<SearchExtraItem[]>,
  delayMs: number,
  onResult: (query: string, items: SearchExtraItem[]) => void,
): () => void {
  let current = true;
  const timer = setTimeout(() => {
    search(text)
      .then((items) => {
        if (current) onResult(text, items);
      })
      .catch(() => {
        if (current) onResult(text, []);
      });
  }, delayMs);
  return () => {
    current = false;
    clearTimeout(timer);
  };
}
