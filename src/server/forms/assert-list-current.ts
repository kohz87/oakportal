import { ConflictError } from "@/lib/errors";
import type { FieldChoice } from "@/lib/forms/options/field-choice";

// The stored list must still be the one the panel opened with: a choice added or removed since would otherwise be dropped (or
// brought back) without a word. Skipped when the panel named no list (an older panel).
export function assertListCurrent(openedWith: readonly string[] | undefined, entries: readonly FieldChoice[]): void {
  if (!openedWith) return;
  if (openedWith.length !== entries.length || openedWith.some((value, index) => entries[index]!.value !== value)) {
    throw new ConflictError("These choices changed. Reload the page.");
  }
}
