import { assertListCurrent } from "./assert-list-current";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { mergeOptionRow } from "./merge-option-row";
import { assertRowsCurrent } from "./assert-rows-current";
import type { OptionRow } from "./option-row-types";

// Turns the builder's rows back into the stored options. Rewording keeps the stored value, a reordered row keeps its value and a
// removed row is simply not in the list. Keys the editor does not own survive.
export function mergeEditedOptions(rows: readonly OptionRow[], entries: readonly FieldChoice[], openedWith?: readonly string[]): unknown[] {
  assertRowsCurrent(rows, entries);
  // The whole list must still be the one the panel opened with: a choice added since would otherwise be dropped without a word.
  assertListCurrent(openedWith, entries);
  const taken = new Set(rows.flatMap((row) => (row.origin !== null && entries[row.origin] ? [entries[row.origin]!.value] : [])));
  return rows.map((row) => mergeOptionRow(row, row.origin === null ? undefined : entries[row.origin], taken));
}
