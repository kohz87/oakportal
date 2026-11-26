// The browser's localStorage, or null when there is no window or access is blocked (private mode).
export function defaultStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
