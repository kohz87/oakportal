import { columnWidthsStorageKey } from "./column-widths-storage-key";
import type { ColumnPercents } from "./resize-columns";
import { defaultStorage } from "./default-storage";

export interface WidthStorageWritable {
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

// Saves the resized widths of one table; null removes them (a reset). A failed write (quota, private mode) is ignored:
// the widths then last for the current page only.
export function writeStoredWidths(
  tableId: string,
  widths: ColumnPercents | null,
  storage: WidthStorageWritable | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    const key = columnWidthsStorageKey(tableId);
    if (widths === null) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(widths));
  } catch {
    // Storage is unavailable; the in-memory widths still apply.
  }
}
