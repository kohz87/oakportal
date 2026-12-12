// The tab an arrow, Home or End key moves to in the document source tab list, or null when the key does not move focus.
// Arrows wrap around; with no current tab in the list, the arrows start from the first tab.
export function sourceTabForKey<T extends string>(key: string, current: T, enabled: readonly T[]): T | null {
  if (enabled.length === 0) return null;
  const last = enabled.length - 1;
  const index = enabled.indexOf(current);
  switch (key) {
    case "ArrowRight":
      return index === -1 ? enabled[0] : enabled[(index + 1) % enabled.length];
    case "ArrowLeft":
      return index === -1 ? enabled[0] : enabled[(index - 1 + enabled.length) % enabled.length];
    case "Home":
      return enabled[0];
    case "End":
      return enabled[last];
    default:
      return null;
  }
}
