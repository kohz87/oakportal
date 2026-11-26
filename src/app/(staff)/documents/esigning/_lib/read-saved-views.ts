import { defaultStorage } from "@/components/ui/default-storage";
import { MAX_SAVED_VIEWS, savedViewSchema, type SavedView } from "./saved-view-schema";

// The saved views for one person. Anything unreadable is dropped.
export function readSavedViews(key: string, storage: Pick<Storage, "getItem"> | null = defaultStorage()): SavedView[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(key);
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const views: SavedView[] = [];
    for (const item of parsed) {
      const result = savedViewSchema.safeParse(item);
      if (result.success) views.push(result.data);
    }
    return views.slice(0, MAX_SAVED_VIEWS);
  } catch {
    return [];
  }
}
