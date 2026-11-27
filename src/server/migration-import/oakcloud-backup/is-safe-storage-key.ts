import { splitSafePath } from "./split-safe-path";

export function isSafeStorageKey(key: string): boolean {
  try {
    splitSafePath(key);
    return true;
  } catch {
    return false;
  }
}
