import type { PagedState } from "./paged-state";
import { readTabMemory } from "./read-tab-memory";

/** The page number of a list remembered under this key, with the search and filter it belonged to. Null when there is none or it is damaged. */
export function readPagedMemory(key: string): PagedState | null {
  try {
    const { page, resetKey } = JSON.parse(readTabMemory(key, "") ?? "null") as Record<string, unknown>;
    return Number.isInteger(page) && (page as number) >= 1 && typeof resetKey === "string" ? { page: page as number, resetKey } : null;
  } catch {
    return null;
  }
}
