import { assertSafeKey } from "@/lib/storage/assert-safe-key";

// True when a storage key is a plain relative path: no absolute path, "..", backslash, NUL, percent-encoded character, empty or "." part.
export function isPlainAssetKey(key: string): boolean {
  try {
    assertSafeKey(key);
  } catch {
    return false;
  }
  return !(key.includes("%") || key.split("/").some((part) => part === "" || part === "."));
}
