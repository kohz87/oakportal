import { columnStorageKey } from "./column-storage-key";
import { defaultStorage } from "./default-storage";

export interface ColumnStorageWritable {
  setItem(key: string, value: string): void;
}

// Saves the visible column keys for a table. A failed write (quota, private mode) is ignored: the choice
// then lasts for the current page only.
export function writeStoredColumns(
  tableId: string,
  keys: readonly string[],
  storage: ColumnStorageWritable | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(columnStorageKey(tableId), JSON.stringify(keys));
  } catch {
    // Storage is unavailable; the in-memory choice still applies.
  }
}
