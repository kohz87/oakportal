import type { OakcloudBackupHandle } from "@/server/migration-import/oakcloud-backup/backup-handle";
import type { TableRead } from "../source-port";
import { coerceRow } from "./coerce-row";
import { columnKindsFor } from "./column-kinds-for";
import { EXCLUDED_TABLES } from "./excluded-tables";
import { matchesRead } from "./matches-read";
import { neededColumns } from "./needed-columns";
import { orderRows } from "./order-rows";
import { projectRow } from "./project-row";

// Reads one table from the backup the way the pg source reads it: filter, sort, then return the requested columns.
export async function readBackupTable(handle: OakcloudBackupHandle, read: TableRead): Promise<Record<string, unknown>[]> {
  const entry = handle.manifest.tables.find((table) => table.name === read.table);
  if (entry === undefined) {
    // Oakcloud leaves these tables out of a backup on purpose (the ACRA register is downloaded again by its sync).
    if (EXCLUDED_TABLES.has(read.table)) return [];
    throw new Error("The backup has no table " + read.table);
  }
  const columns = neededColumns(read);
  for (const column of columns) {
    if (!entry.columns.includes(column)) throw new Error("The backup table " + read.table + " has no column " + column);
  }
  const kinds = columnKindsFor(read.table);
  const exact = new Set(columns.filter((column) => kinds[column] === "numeric" || kinds[column] === "bigint"));
  const matched: Record<string, unknown>[] = [];
  for await (const raw of handle.readTableRows(read.table, exact)) {
    if (matchesRead(raw, read)) matched.push(coerceRow(raw, columns, kinds));
  }
  orderRows(matched, read.orderBy ?? []);
  return matched.map((row) => projectRow(row, read.columns));
}
