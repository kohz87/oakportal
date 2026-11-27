import { defaultStorage } from "@/components/ui/default-storage";
import type { CompanySavedView } from "./company-saved-view-schema";

// Saves the list. A failed write (quota, private mode) is ignored and the views last for this page only.
export function writeCompanySavedViews(key: string, views: readonly CompanySavedView[], storage: Pick<Storage, "setItem"> | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(views));
  } catch {
    // Storage is unavailable.
  }
}
