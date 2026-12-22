const PREFIX = "oakportal.tab.";

/** The value remembered for this tab under this key, or null when there is none, it has another type, or storage is not available. */
export function readTabMemory<T extends string | number>(key: string, initial: T): T | null {
  try {
    const raw = window.sessionStorage.getItem(PREFIX + key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === typeof initial ? (parsed as T) : null;
  } catch {
    return null;
  }
}
