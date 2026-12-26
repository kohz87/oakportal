import { ValidationError } from "@/lib/errors";
import { shownCode } from "@/lib/labels/shown-code";
import type { RestoreArchive, RowUpgrade, TableColumn } from "./restore-types";

// Compares each model's backup rows with the live table, for refusals and notices only (the insert's columns come later, from pick-insert-columns.ts).
// A live column the backup lacks is left to Postgres (its default or NULL). One that is NOT NULL with no default refuses the whole
// restore (nothing has changed yet). A backup column the table no longer has is dropped. Models that hold no rows are skipped.
export function buildRowUpgrade(archive: RestoreArchive, tables: Map<string, TableColumn[]>): RowUpgrade {
  const refused: string[] = [];
  const filled: string[] = [];
  const dropped: string[] = [];
  for (const [model, rows] of Object.entries(archive.rows)) {
    if (rows.length === 0) continue;
    const live = tables.get(model);
    if (!live) throw new ValidationError("This backup holds records of " + shownCode(model) + ", which this version does not have, so it cannot be restored.");
    const keys = new Set(rows.flatMap((row) => Object.keys(row)));
    const liveNames = new Set(live.map((column) => column.name));
    for (const column of live) {
      if (keys.has(column.name)) continue;
      if (column.nullable || column.hasDefault) filled.push(shownCode(model + "." + column.name));
      else refused.push(shownCode(model + "." + column.name));
    }
    for (const key of keys) if (!liveNames.has(key)) dropped.push(shownCode(model + "." + key));
  }
  if (refused.length > 0) {
    throw new ValidationError(
      "This backup is from an earlier version and has no value for " + refused.join(", ") + ", which this version requires and cannot fill in, so it cannot be restored. Nothing was changed.",
    );
  }
  const notices: string[] = [];
  if (filled.length > 0) notices.push("Upgraded from an earlier version: fields added since the backup were given their default or left empty: " + filled.join(", ") + ".");
  if (dropped.length > 0) notices.push("Upgraded from an earlier version: fields the backup holds that no longer exist were dropped: " + dropped.join(", ") + ".");
  return { notices };
}
