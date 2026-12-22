const PREFIX = "oakportal.tab.";

/** Remembers a value for this tab under this key. With storage blocked the value is kept only by the page's own state. */
export function writeTabMemory(key: string, value: string | number): void {
  try {
    window.sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage is not available: nothing is remembered across a navigation.
  }
}
