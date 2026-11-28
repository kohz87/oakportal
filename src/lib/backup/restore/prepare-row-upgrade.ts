import { db } from "@/lib/db/client";
import { buildRowUpgrade } from "./build-row-upgrade";
import { readTableColumns } from "./read-table-columns";
import type { RestoreArchive, RowUpgrade } from "./restore-types";

// For a backup from an earlier version: works out, from the live tables, how its rows are upgraded. Throws a ValidationError
// (before any data changes) when a required column has no value to give.
export async function prepareRowUpgrade(archive: RestoreArchive): Promise<RowUpgrade> {
  const models = Object.keys(archive.rows);
  return buildRowUpgrade(archive, await readTableColumns(db, models));
}
