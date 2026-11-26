import { defaultStorage } from "@/components/ui/default-storage";
import type { SavedView } from "./saved-view-schema";

// Saves the list. A failed write (quota, private mode) is ignored and the views last for this page only.
export function writeSavedViews(key: string, views: readonly SavedView[], storage: Pick<Storage, "setItem"> | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(views));
  } catch {
    // Storage is unavailable.
  }
}
