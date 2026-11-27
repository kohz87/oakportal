import { defaultStorage } from "@/components/ui/default-storage";
import { companySavedViewSchema, MAX_COMPANY_SAVED_VIEWS, type CompanySavedView } from "./company-saved-view-schema";

// The saved views for one person. Anything unreadable is dropped.
export function readCompanySavedViews(key: string, storage: Pick<Storage, "getItem"> | null = defaultStorage()): CompanySavedView[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(key);
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const views: CompanySavedView[] = [];
    for (const item of parsed) {
      const result = companySavedViewSchema.safeParse(item);
      if (result.success) views.push(result.data);
    }
    return views.slice(0, MAX_COMPANY_SAVED_VIEWS);
  } catch {
    return [];
  }
}
