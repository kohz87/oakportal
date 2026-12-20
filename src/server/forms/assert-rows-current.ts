import { ConflictError } from "@/lib/errors";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { OptionChildRow } from "./option-row-types";

// A row that names the stored value it came from must still find that value at its index. When the choices changed since the
// panel was opened (another save removed or moved one), the save is refused instead of putting a value on the wrong wording.
export function assertRowsCurrent(rows: readonly OptionChildRow[], entries: readonly FieldChoice[]): void {
  for (const row of rows) {
    if (row.origin === null || row.originValue === undefined || row.originValue === null) continue;
    if (entries[row.origin]?.value !== row.originValue) throw new ConflictError("These choices changed. Reload the page.");
  }
}
