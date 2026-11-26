import { columnStorageKey } from "./column-storage-key";
import { defaultStorage } from "./default-storage";

export interface ColumnStorageLike {
  getItem(key: string): string | null;
}

// Reads the saved column keys for a table. Returns null when nothing usable is stored, when storage is
// unavailable (private mode, no window) or when the saved value is not a list of strings.
export function readStoredColumns(tableId: string, storage: ColumnStorageLike | null = defaultStorage()): string[] | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(columnStorageKey(tableId));
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return null;
  }
}
