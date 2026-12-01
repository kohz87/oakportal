// Applies a search change after a short pause, so typing does not reload the list on every key. Clearing the box applies at
// once, so the list resets as soon as the clear button is pressed. The returned function cancels a change not yet applied.
export function scheduleLiveSearch(text: string, delayMs: number, apply: (text: string) => void): () => void {
  if (text.trim() === "") {
    apply(text);
    return () => {};
  }
  const timer = setTimeout(() => apply(text), delayMs);
  return () => clearTimeout(timer);
}
