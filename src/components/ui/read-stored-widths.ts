import { columnWidthsStorageKey } from "./column-widths-storage-key";
import type { ColumnPercents } from "./resize-columns";
import { defaultStorage } from "./default-storage";

export interface WidthStorageLike {
  getItem(key: string): string | null;
}

// Keys are code identifiers; a width is a percent above 0 and at most 100. Anything else is dropped.
const KEY = /^[A-Za-z0-9_-]+$/;

// Reads the saved column widths for a table. Returns null when nothing usable is stored, when storage is unavailable
// (private mode, no window), when the saved value is not an object, or when no entry survives the checks. Never throws.
export function readStoredWidths(tableId: string, storage: WidthStorageLike | null = defaultStorage()): ColumnPercents | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(columnWidthsStorageKey(tableId));
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    const kept: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (KEY.test(key) && typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 100) kept[key] = value;
    }
    return Object.keys(kept).length > 0 ? kept : null;
  } catch {
    return null;
  }
}
